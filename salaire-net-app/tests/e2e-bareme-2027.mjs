// Build 4/7 (ticket 13) — e2e de /bareme-ir-2027, page éditoriale sans JS de
// calcul : le HTML stampé au build doit servir les 5 tranches (mensuel +
// annuel), la comparaison 2026 → 2027, la méthode 10 000 et les 8 exemples ;
// bandeau projet daté ; maillage ADR §4 ; responsive 1440/390 (tableaux
// scrollables localement, zéro débordement page) ; console sans erreur.
import { chromium } from '@playwright/test';
import { PREVIEW_URL } from './bulletin-ref.mjs';
import { capture } from './helpers.mjs';

const URL_BAREME = new URL('bareme-ir-2027', PREVIEW_URL).href;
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
if (!titre.includes('Barème IR 2027')) throw new Error('Title barème 2027 inattendu');
const canon = await page.getAttribute('link[rel="canonical"]', 'href');
if (canon !== 'https://calculateur-salaire.ma/bareme-ir-2027') {
  throw new Error(`Canonical inattendu : ${canon}`);
}
const ogImg = await page.getAttribute('meta[property="og:image"]', 'content');
if (!ogImg || !ogImg.includes('og-bareme-ir-2027-1200x630.png')) {
  throw new Error(`og:image absente ou fausse : ${ogImg}`);
}

// Bandeau projet : statut assumé + date de vérification stampée.
const projet = await page.textContent('.banner-projet');
if (!projet.includes('non voté') || !projet.includes('Bulletin officiel')) {
  throw new Error(`Bandeau projet incomplet : ${projet}`);
}

// 2) Les 6 tableaux éditoriaux : mensuel, annuel, changements, méthode, FP, exemples.
const tables = await page.$$eval('section.card.editorial table.ledger', (els) =>
  els.map((t) =>
    [...t.querySelectorAll('tbody tr')].map((tr) =>
      [...tr.children].map((td) => td.textContent.trim()),
    ),
  ),
);
console.log('tableaux:', tables.length);
if (tables.length !== 6) {
  throw new Error(
    `6 tableaux attendus (mensuel, annuel, changements, méthode, FP, exemples), ${tables.length} trouvés`,
  );
}
const [mensuel, annuel, changements, methode, fp, exemples] = tables;

// Barème mensuel : 5 tranches, T1 → T5, marginal 37 %.
if (mensuel.length !== 5) throw new Error(`Barème mensuel : 5 lignes attendues, ${mensuel.length}`);
if (mensuel[0][0] !== 'T1' || mensuel[4][0] !== 'T5') {
  throw new Error(`Barème mensuel : T1→T5 attendus, trouvés ${mensuel[0][0]}→${mensuel[4][0]}`);
}
if (!mensuel[4].includes('37 %')) throw new Error('Barème mensuel : T5 doit afficher 37 %');
if (norm(mensuel[0][1]) !== norm('0,00 – 5 000,00')) {
  throw new Error(`Barème mensuel : exonération inattendue « ${mensuel[0][1]} »`);
}

// Barème annuel : 5 tranches, exonération 60 000, dernière borne 180 001.
if (annuel.length !== 5) throw new Error(`Barème annuel : 5 lignes attendues, ${annuel.length}`);
if (norm(annuel[0][1]) !== norm('0,00 – 60 000,00')) {
  throw new Error(`Barème annuel : exonération inattendue « ${annuel[0][1]} »`);
}
if (!norm(annuel[4][1]).startsWith(norm('180 001,00')) || !annuel[4].includes('37 %')) {
  throw new Error(`Barème annuel : dernière tranche inattendue ${annuel[4].join(' | ')}`);
}

// Comparaison 2026 → 2027 : tranche 30 % supprimée, FP 45 %.
if (changements.length !== 7) {
  throw new Error(`Changements : 7 lignes attendues, ${changements.length}`);
}
const ligneChange = (nom) => changements.find((r) => r[0].startsWith(nom));
const t30 = ligneChange('Tranche 30');
if (!t30 || !t30[2].includes('supprimée')) {
  throw new Error(`Changements : tranche 30 % doit être supprimée (${t30 ? t30.join(' | ') : 'absente'})`);
}
const fpChange = ligneChange('Frais professionnels');
if (!fpChange || !fpChange[2].includes('45 %')) {
  throw new Error(`Changements : FP 2027 attendus à 45 % (${fpChange ? fpChange.join(' | ') : 'absent'})`);
}

// Méthode : 8 lignes, SNI 6 588,53, IR 158,85, net 10 346,35.
if (methode.length !== 8) throw new Error(`Méthode : 8 lignes attendues, ${methode.length}`);
const ligne = (nom) => methode.find((r) => r[0].startsWith(nom));
for (const [nom, valeur] of [
  ['SNI', '6 588,53'],
  ['IR net', '−158,85'],
  ['Net à payer', '10 346,35'],
]) {
  const r = ligne(nom);
  if (!r) throw new Error(`Méthode : ligne « ${nom} » absente`);
  if (norm(r[1]) !== norm(valeur)) {
    throw new Error(`Méthode : « ${nom} » = « ${r[1]} » au lieu de « ${valeur} »`);
  }
}

// Frais professionnels : 1 ligne à 45 %, plafond mensuel 2 916,67.
if (fp.length !== 1) throw new Error(`FP : 1 ligne attendue, ${fp.length}`);
if (!fp[0].includes('45 %')) {
  throw new Error(`FP : taux attendu 45 %, trouvé ${fp[0].join(' | ')}`);
}
if (norm(fp[0][3]) !== norm('2 916,67')) {
  throw new Error(`FP : plafond mensuel attendu 2 916,67, trouvé « ${fp[0][3]} »`);
}

// Exemples : 8 lignes, SMIG 3 422,72 → 4 192,03, ligne forte 10 000.
if (exemples.length !== 8) throw new Error(`Exemples : 8 lignes attendues, ${exemples.length}`);
if (!norm(exemples[0][0]).startsWith(norm('3 422,72')) || norm(exemples[0][3]) !== norm('4 192,03')) {
  throw new Error(`Exemples : ligne SMIG inattendue ${exemples[0].join(' | ')}`);
}
const forte = exemples.find((r) => norm(r[0]).startsWith(norm('10 000')));
if (!forte || norm(forte[1]) !== norm('6 588,53') || norm(forte[3]) !== norm('10 346,35')) {
  throw new Error(`Exemples : ligne 10 000 inattendue ${forte ? forte.join(' | ') : 'absente'}`);
}

// 3) Lexique (CONTEXT.md) : T1–T5, « déduction fiscale », jamais « retenue fiscale ».
const texte = await page.textContent('main');
for (const token of ['T1', 'T5', 'SNI', 'SBI', 'déduction fiscale']) {
  if (!texte.includes(token)) throw new Error(`Lexique : « ${token} » absent`);
}
if (texte.includes('retenue fiscale')) throw new Error('Lexique : « retenue fiscale » interdit');
if (texte.includes('palier')) throw new Error('Lexique : « palier » interdit (tranches T1–T5)');

// 4) Maillage sortant (ADR §4) : bandeaux comparateur + simulateur, barème 2026, guides.
await page.waitForSelector('.bandeau[href="/salaire-net-2027"]');
await page.waitForSelector('.bandeau[href="/"]');
for (const href of ['/bareme-ir-2026', '/salaire-net-8000', '/salaire-net-10000']) {
  await page.waitForSelector(`a[href="${href}"]`);
}
// Bandeau comparateur : l'écart stampé par le moteur doit être visible.
const bandeau2027 = await page.textContent('.bandeau[href="/salaire-net-2027"]');
if (!bandeau2027.includes('442,71')) {
  throw new Error(`Bandeau comparateur : écart +442,71 absent (${bandeau2027})`);
}

// 5) Capture desktop.
await capture(page, 'e2e-bareme-2027-desktop-1440.png');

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
    label: sc.getAttribute('aria-labelledby'),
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
// Les tableaux barème (mensuel, annuel, FP, exemples) tiennent à 390 px ;
// seules les tables compactes (méthode, changements) peuvent défiler.
for (const label of ['t-bareme-mensuel', 't-bareme-annuel', 't-fp', 't-exemples']) {
  const t = check.scrolls.find((s) => s.label === label);
  if (!t) throw new Error(`Tableau ${label} introuvable à 390 px`);
  if (t.dehors > 1) throw new Error(`Tableau ${label} trop large à 390 px : ${t.dehors}px`);
}
if (check.ctaMin < 44) throw new Error(`CTA bandeau < 44 px : ${check.ctaMin}px`);
await capture(mob, 'e2e-bareme-2027-mobile-390.png');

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
console.log(
  'e2e barème 2027 OK : 6 tableaux (5+5+7+8+1+8 lignes), oracles centime, bandeau projet, maillage, 1440/390, console 0 erreur',
);
