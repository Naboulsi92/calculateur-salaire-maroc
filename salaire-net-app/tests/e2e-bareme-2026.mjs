// Build 3/7 (ticket 12) — e2e de /bareme-ir-2026, page éditoriale sans JS de
// calcul : le HTML stampé au build doit servir les 6 tranches (mensuel +
// annuel), la méthode 10 000 et les 7 exemples ; maillage ADR §4 ; responsive
// 1440/390 (tableaux scrollables localement, zéro débordement page) ; console
// sans erreur.
import { chromium } from '@playwright/test';
import { PREVIEW_URL } from './bulletin-ref.mjs';
import { capture } from './helpers.mjs';

const URL_BAREME = new URL('bareme-ir-2026', PREVIEW_URL).href;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.replace(/[\s.,]/g, '');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

// Console propre (desktop + mobile) : tout message d'erreur = échec en fin.
// Bruit d'infrastructure connu, filtré : le beacon Cloudflare RUM ne passe le
// CORS qu'au domaine de prod — en preview localhost ses réponses OPTIONS
// sont rejetées. Ce n'est pas un défaut de la page.
const estBruit = (m) =>
  m.includes('cloudflareinsights.com/cdn-cgi/rum') &&
  (m.includes('CORS') || m.includes('ERR_FAILED'));
const erreurs = [];
const echecs = []; // URLs des requêtes réseau échouées (corrélation du bruit RUM)
page.on('console', (m) => {
  if (m.type() === 'error' && !estBruit(m.text())) erreurs.push(m.text());
});
page.on('pageerror', (e) => erreurs.push(String(e)));
page.on('requestfailed', (r) => echecs.push(r.url()));

// 1) Chargement + métadonnées stampées
await page.goto(URL_BAREME, { waitUntil: 'domcontentloaded' });
await attendre(300);
const titre = await page.title();
console.log('titre:', titre);
if (!titre.includes('Barème IR 2026')) throw new Error('Title barème inattendu');
const canon = await page.getAttribute('link[rel="canonical"]', 'href');
if (canon !== 'https://calculateur-salaire.ma/bareme-ir-2026') {
  throw new Error(`Canonical inattendu : ${canon}`);
}
const ogImg = await page.getAttribute('meta[property="og:image"]', 'content');
if (!ogImg || !ogImg.includes('og-bareme-ir-2026-1200x630.png')) {
  throw new Error(`og:image absente ou fausse : ${ogImg}`);
}

// 2) Les 5 tableaux éditoriaux : mensuel, annuel, méthode, FP, exemples.
const tables = await page.$$eval('section.card.editorial table.ledger', (els) =>
  els.map((t) =>
    [...t.querySelectorAll('tbody tr')].map((tr) =>
      [...tr.children].map((td) => td.textContent.trim()),
    ),
  ),
);
console.log('tableaux:', tables.length);
if (tables.length !== 5) {
  throw new Error(`5 tableaux attendus (mensuel, annuel, méthode, FP, exemples), ${tables.length} trouvés`);
}
const [mensuel, annuel, methode, fp, exemples] = tables;

// Barème mensuel : 6 tranches, T1 → T6, marginal 37 %.
if (mensuel.length !== 6) throw new Error(`Barème mensuel : 6 lignes attendues, ${mensuel.length}`);
if (mensuel[0][0] !== 'T1' || mensuel[5][0] !== 'T6') {
  throw new Error(`Barème mensuel : T1→T6 attendus, trouvés ${mensuel[0][0]}→${mensuel[5][0]}`);
}
if (!mensuel[5].includes('37 %')) throw new Error('Barème mensuel : T6 doit afficher 37 %');

// Barème annuel : 6 tranches, exonération 40 000, dernière borne 180 001.
if (annuel.length !== 6) throw new Error(`Barème annuel : 6 lignes attendues, ${annuel.length}`);
if (norm(annuel[0][1]) !== norm('0,00 – 40 000,00')) {
  throw new Error(`Barème annuel : exonération inattendue « ${annuel[0][1]} »`);
}
if (!norm(annuel[5][1]).startsWith(norm('180 001,00')) || !annuel[5].includes('37 %')) {
  throw new Error(`Barème annuel : dernière tranche inattendue ${annuel[5].join(' | ')}`);
}

// Méthode : 8 lignes, SNI 7 005,20, IR 601,56, net 9 903,64.
if (methode.length !== 8) throw new Error(`Méthode : 8 lignes attendues, ${methode.length}`);
const ligne = (nom) => methode.find((r) => r[0].startsWith(nom));
for (const [nom, valeur] of [
  ['SNI', '7 005,20'],
  ['IR net', '−601,56'],
  ['Net à payer', '9 903,64'],
]) {
  const r = ligne(nom);
  if (!r) throw new Error(`Méthode : ligne « ${nom} » absente`);
  if (norm(r[1]) !== norm(valeur)) {
    throw new Error(`Méthode : « ${nom} » = « ${r[1]} » au lieu de « ${valeur} »`);
  }
}

// Frais professionnels : 2 lignes (35 % puis 25 %), plafond mensuel 2 916,67.
if (fp.length !== 2) throw new Error(`FP : 2 lignes attendues, ${fp.length}`);
if (!fp[0].includes('35 %') || !fp[1].includes('25 %')) {
  throw new Error(`FP : taux attendus 35 % puis 25 %, trouvés ${fp[0].join(' | ')} / ${fp[1].join(' | ')}`);
}
if (norm(fp[1][3]) !== norm('2 916,67')) {
  throw new Error(`FP : plafond mensuel attendu 2 916,67, trouvé « ${fp[1][3]} »`);
}

// Exemples : 7 lignes, SMIG 3 422,72 → 4 192,03, ligne forte 10 000.
if (exemples.length !== 7) throw new Error(`Exemples : 7 lignes attendues, ${exemples.length}`);
if (!norm(exemples[0][0]).startsWith(norm('3 422,72')) || norm(exemples[0][3]) !== norm('4 192,03')) {
  throw new Error(`Exemples : ligne SMIG inattendue ${exemples[0].join(' | ')}`);
}
const forte = exemples.find((r) => norm(r[0]).startsWith(norm('10 000')));
if (!forte || norm(forte[1]) !== norm('7 005,20') || norm(forte[3]) !== norm('9 903,64')) {
  throw new Error(`Exemples : ligne 10 000 inattendue ${forte ? forte.join(' | ') : 'absente'}`);
}

// 3) Lexique (CONTEXT.md) : T1–T6, « déduction fiscale », jamais « retenue fiscale ».
const texte = await page.textContent('main');
for (const token of ['T1', 'T6', 'SNI', 'SBI', 'déduction fiscale']) {
  if (!texte.includes(token)) throw new Error(`Lexique : « ${token} » absent`);
}
if (texte.includes('retenue fiscale')) throw new Error('Lexique : « retenue fiscale » interdit');

// 4) Maillage sortant (ADR §4) : bandeaux 2027 + simulateur, guides 8000/10000.
await page.waitForSelector('.bandeau[href="/salaire-net-2027"]');
await page.waitForSelector('.bandeau[href="/"]');
for (const href of ['/salaire-net-8000', '/salaire-net-10000']) {
  await page.waitForSelector(`a[href="${href}"]`);
}
// Bandeau 2027 : l'écart stampé par le moteur doit être visible.
const bandeau2027 = await page.textContent('.bandeau[href="/salaire-net-2027"]');
if (!bandeau2027.includes('442,71')) {
  throw new Error(`Bandeau 2027 : écart +442,71 absent (${bandeau2027})`);
}

// 5) Capture desktop.
await capture(page, 'e2e-bareme-2026-desktop-1440.png');

// 6) Responsive mobile 390 : zéro débordement page, tableaux larges confinés
//    dans leur conteneur scrollable, CTA ≥ 44 px.
const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
mob.on('console', (m) => {
  if (m.type() === 'error' && !estBruit(m.text())) erreurs.push(m.text());
});
mob.on('pageerror', (e) => erreurs.push(String(e)));
mob.on('requestfailed', (r) => echecs.push(r.url()));
await mob.goto(URL_BAREME, { waitUntil: 'domcontentloaded' });
await attendre(300);
const check = await mob.evaluate(() => {
  const scrolls = [...document.querySelectorAll('.table-scroll')].map((sc) => ({
    dehors: sc.scrollWidth - sc.clientWidth,
    overflowX: getComputedStyle(sc).overflowX,
  }));
  const cta = [...document.querySelectorAll('.bandeau-cta')].map((el) =>
    el.getBoundingClientRect().height,
  );
  return {
    overflow: document.documentElement.scrollWidth,
    scrolls,
    ctaMin: Math.round(Math.min(...cta)),
  };
});
console.log('mobile 390:', JSON.stringify(check));
if (check.overflow > 390 + 1) throw new Error(`Débordement page mobile : ${check.overflow}px`);
if (check.scrolls.some((t) => t.overflowX !== 'auto')) {
  throw new Error(`Tableau non scrollable : ${JSON.stringify(check.scrolls)}`);
}
// Les 4 tableaux barème tiennent à 390 px (taux + somme à déduire visibles
// sans scroll caché) : seule la table compacte de la méthode peut déborder.
if (check.scrolls.some((t) => t.dehors > 1)) {
  throw new Error(`Tableau barème trop large à 390 px : ${JSON.stringify(check.scrolls)}`);
}
if (check.ctaMin < 44) throw new Error(`CTA bandeau < 44 px : ${check.ctaMin}px`);
await capture(mob, 'e2e-bareme-2026-mobile-390.png');

if (erreurs.length) {
  // Corrélation bruit : « Failed to load resource: net::ERR_FAILED » nu n'a
  // pas d'URL dans le message — on le franchit SEULEMENT si tous les échecs
  // réseau observés sont des requêtes du beacon RUM Cloudflare (preview localhost).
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
console.log('e2e barème 2026 OK : 5 tableaux (6+6+8+2+7 lignes), oracles centime, maillage, 1440/390, console 0 erreur');
