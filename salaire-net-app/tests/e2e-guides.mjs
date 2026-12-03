// Build 7/7 — e2e du hub /guides : les 8 pages de la vague, leur chiffre
// d'accroche moteur, la 3e pill « Guides » et le responsive 390 px.
import { chromium } from '@playwright/test';
import { PREVIEW_URL } from './bulletin-ref.mjs';
import { capture } from './helpers.mjs';

const URL_GUIDES = new URL('guides', PREVIEW_URL).href;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.replace(/[\s.,]/g, '');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const estBruit = (m) =>
  m.includes('cloudflareinsights.com/cdn-cgi/rum') &&
  (m.includes('CORS') || m.includes('ERR_FAILED'));
const erreurs = [];
const echecs = [];
page.on('console', (m) => {
  if (m.type() === 'error' && !estBruit(m.text())) erreurs.push(m.text());
});
page.on('pageerror', (e) => erreurs.push(String(e)));
page.on('requestfailed', (r) => echecs.push(r.url()));

// 1) Chargement + métadonnées.
await page.goto(URL_GUIDES, { waitUntil: 'domcontentloaded' });
await attendre(300);
const titre = await page.title();
console.log('titre:', titre);
if (!titre.includes('Guides salaire Maroc 2026')) {
  throw new Error(`Title hub inattendu : ${titre}`);
}
const canon = await page.getAttribute('link[rel="canonical"]', 'href');
if (canon !== 'https://calculateur-salaire.ma/guides') {
  throw new Error(`Canonical inattendu : ${canon}`);
}
const ogImg = await page.getAttribute('meta[property="og:image"]', 'content');
if (!ogImg || !ogImg.includes('og-guides-1200x630.png')) {
  throw new Error(`og:image absente ou fausse : ${ogImg}`);
}
const h1 = (await page.textContent('h1')).replace(/\s+/g, ' ').trim();
if (h1 !== 'Guides salaire et IR au Maroc 2026') {
  throw new Error(`H1 inattendu : « ${h1} »`);
}

// 2) Les 8 lignes : 2 outils + 6 guides, dans l'ordre de la vague.
const lignes = await page.$$eval('.guide-list a', (as) =>
  as.map((a) => ({
    href: new URL(a.getAttribute('href'), location.origin).pathname,
    titre: a.querySelector('.guide-titre').textContent.trim(),
    chiffre: a.querySelector('.guide-chiffre').textContent.replace(/\s+/g, ' ').trim(),
  })),
);
console.log('lignes:', JSON.stringify(lignes));
if (lignes.length !== 8) throw new Error(`8 lignes attendues, ${lignes.length} trouvées`);
const attendu = [
  ['/', 'Simulateur brut → net', '9 903,64'],
  ['/salaire-net-2027', 'Comparateur 2026 → 2027', '+442,71'],
  ['/salaire-net-8000', 'Quel brut pour 8 000 MAD net ?', '7 671,06'],
  ['/salaire-net-10000', 'Quel brut pour 10 000 MAD net ?', '10 126,92'],
  ['/bareme-ir-2026', 'Barème IR 2026', '601,56'],
  ['/bareme-ir-2027', 'Barème IR 2027 (PLF)', '158,85'],
  ['/smig-maroc', 'SMIG Maroc 2026', '3 422,72'],
  ['/heures-supplementaires', 'Heures supplémentaires', '+496,89'],
];
for (const [index, [href, titreLigne, chiffre]] of attendu.entries()) {
  const l = lignes[index];
  if (l.href !== href) throw new Error(`Ligne ${index + 1} : href ${l.href} au lieu de ${href}`);
  if (l.titre !== titreLigne) {
    throw new Error(`Ligne ${index + 1} : titre « ${l.titre} » au lieu de « ${titreLigne} »`);
  }
  if (!norm(l.chiffre).startsWith(norm(chiffre))) {
    throw new Error(`Ligne ${index + 1} : chiffre « ${l.chiffre} » sans ${chiffre}`);
  }
}

// 3) Les sections sont distinctes : outils (2) puis guides (6).
const tailles = await page.$$eval('.guide-list', (uls) =>
  uls.map((ul) => ul.querySelectorAll('li').length),
);
if (tailles.join(',') !== '2,6') {
  throw new Error(`Répartition outils/guides attendue 2,6 — trouvée ${tailles.join(',')}`);
}

// 4) Lexique + prose chiffrée + maillage.
const texte = (await page.textContent('body')).replace(/\s+/g, ' ');
for (const token of [
  'brut de base',
  'déduction fiscale',
  'SBI',
  'article 201',
  '10 346,35',
  '4 192,03',
  '654,50',
]) {
  if (!texte.includes(token)) throw new Error(`Prose : « ${token} » absent`);
}
if (texte.includes('retenue fiscale')) throw new Error('Lexique : « retenue fiscale » interdit');
if (texte.includes('palier')) throw new Error('Lexique : « palier » interdit');
const bandeau = await page.getAttribute('.bandeau', 'href');
if (bandeau !== '/') throw new Error(`Bandeau vers « ${bandeau} » au lieu de /`);

// 5) Sélecteur : 3 pills, « Guides » courant sur le hub seulement.
const nav = await page.$$eval('.seg-nav a', (as) =>
  as.map((a) => ({
    href: a.getAttribute('href'),
    courant: a.getAttribute('aria-current') === 'page',
    largeur: Math.round(a.getBoundingClientRect().width),
  })),
);
console.log('nav:', JSON.stringify(nav));
if (nav.length !== 3) throw new Error(`3 pills attendues, ${nav.length}`);
if (!nav.every((p) => p.largeur === nav[0].largeur)) {
  throw new Error(`Pills de largeurs inégales : ${nav.map((p) => p.largeur).join(',')}`);
}
const courante = nav.filter((p) => p.courant);
if (courante.length !== 1 || courante[0].href !== '/guides') {
  throw new Error(`Pill courante inattendue : ${JSON.stringify(courante)}`);
}

await capture(page, 'e2e-guides-desktop-1440.png');

// 6) Mobile 390 : zéro débordement de page, chiffres empilés, CTA ≥ 44 px.
const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
mob.on('console', (m) => {
  if (m.type() === 'error' && !estBruit(m.text())) erreurs.push(m.text());
});
mob.on('pageerror', (e) => erreurs.push(String(e)));
mob.on('requestfailed', (r) => echecs.push(r.url()));
await mob.goto(URL_GUIDES, { waitUntil: 'domcontentloaded' });
await attendre(300);
const check = await mob.evaluate(() => {
  const rows = [...document.querySelectorAll('.guide-list a')].slice(0, 2).map((a) => {
    const titre = a.querySelector('.guide-titre').getBoundingClientRect();
    const chiffre = a.querySelector('.guide-chiffre').getBoundingClientRect();
    return {
      empile: chiffre.top >= titre.bottom - 1,
      gauche: Math.round(chiffre.left - a.getBoundingClientRect().left),
    };
  });
  const cta = [...document.querySelectorAll('.bandeau-cta')].map((el) =>
    el.getBoundingClientRect().height,
  );
  return {
    overflow: document.documentElement.scrollWidth,
    rows,
    ctaMin: Math.round(Math.min(...cta)),
  };
});
console.log('mobile 390:', JSON.stringify(check));
if (check.overflow > 390 + 1) throw new Error(`Débordement page mobile : ${check.overflow}px`);
if (check.rows.some((r) => !r.empile)) {
  throw new Error(`Chiffre non empilé à 390 px : ${JSON.stringify(check.rows)}`);
}
if (check.ctaMin < 44) throw new Error(`CTA bandeau < 44 px : ${check.ctaMin}px`);
await capture(mob, 'e2e-guides-mobile-390.png');

if (erreurs.length) {
  // Même corrélation que les autres e2e : le message « Failed to load resource:
  // net::ERR_FAILED » est nu (aucune URL). On le franchit seulement si tous les
  // échecs réseau sont des requêtes du beacon RUM Cloudflare en preview locale.
  const beaconSeulement = echecs.length > 0 && echecs.every((u) => u.includes('cloudflareinsights.com'));
  const finales = beaconSeulement
    ? erreurs.filter((m) => !(m.includes('Failed to load resource') && m.includes('net::ERR_FAILED')))
    : erreurs;
  if (finales.length) {
    throw new Error(`Erreurs console (${finales.length}) : ${finales.join(' | ')}`);
  }
}
await page.close();
await mob.close();
await browser.close();
console.log(
  'e2e GUIDES OK : 8 liens (2 outils + 6 guides), chiffres moteur, 3 pills, lexique, maillage, 1440/390, console 0 erreur',
);
