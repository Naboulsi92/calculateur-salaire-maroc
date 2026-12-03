// Build 5/7 (ticket 14) — e2e de /smig-maroc, page éditoriale evergreen sans JS
// de calcul : le HTML stampé au build doit servir le SMIG horaire/mensuel, la
// hausse 2025 → 2026, le bulletin au SMIG, le SMAG et la comparaison IR
// 2026 → 2027 ; maillage ADR §4 ; responsive 1440/390 (tableaux scrollables
// localement, zéro débordement page) ; console sans erreur.
import { chromium } from '@playwright/test';
import { PREVIEW_URL } from './bulletin-ref.mjs';
import { capture } from './helpers.mjs';

const URL_SMIG = new URL('smig-maroc', PREVIEW_URL).href;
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
await page.goto(URL_SMIG, { waitUntil: 'domcontentloaded' });
await attendre(300);
const titre = await page.title();
console.log('titre:', titre);
if (!titre.includes('SMIG Maroc 2026')) throw new Error(`Title SMIG inattendu : ${titre}`);
const canon = await page.getAttribute('link[rel="canonical"]', 'href');
if (canon !== 'https://calculateur-salaire.ma/smig-maroc') {
  throw new Error(`Canonical inattendu : ${canon}`);
}
const ogImg = await page.getAttribute('meta[property="og:image"]', 'content');
if (!ogImg || !ogImg.includes('og-smig-maroc-1200x630.png')) {
  throw new Error(`og:image absente ou fausse : ${ogImg}`);
}

// 2) Les 5 tableaux éditoriaux : montant, historique, bulletin, SMAG, IR 2027.
const tables = await page.$$eval('section.card.editorial table.ledger', (els) =>
  els.map((t) =>
    [...t.querySelectorAll('tbody tr')].map((tr) =>
      [...tr.children].map((td) => td.textContent.trim()),
    ),
  ),
);
console.log('tableaux:', tables.length);
if (tables.length !== 5) {
  throw new Error(
    `5 tableaux attendus (montant, historique, bulletin, SMAG, IR 2027), ${tables.length} trouvés`,
  );
}
const [montant, historique, bulletin, smag, ir2027] = tables;

// Montant : 3 lignes, horaire 17,92, mensuel 3 422,72, annuel 41 072,64.
if (montant.length !== 3) throw new Error(`Montant : 3 lignes attendues, ${montant.length}`);
if (norm(montant[0][1]) !== norm('17,92 MAD')) {
  throw new Error(`Montant : horaire inattendu « ${montant[0][1]} »`);
}
if (norm(montant[1][1]) !== norm('3 422,72 MAD')) {
  throw new Error(`Montant : mensuel inattendu « ${montant[1][1]} »`);
}
if (norm(montant[2][1]) !== norm('41 072,64 MAD')) {
  throw new Error(`Montant : équivalent annuel inattendu « ${montant[2][1]} »`);
}

// Historique : 2 lignes, 2025 → 2026, +156,62 (+4,80 %).
if (historique.length !== 2) throw new Error(`Historique : 2 lignes attendues, ${historique.length}`);
if (historique[0][0] !== '2025' || historique[1][0] !== '2026') {
  throw new Error(`Historique : 2025→2026 attendus, trouvés ${historique[0][0]}→${historique[1][0]}`);
}
if (norm(historique[0][1]) !== norm('17,10') || norm(historique[0][2]) !== norm('3 266,10')) {
  throw new Error(`Historique : ligne 2025 inattendue ${historique[0].join(' | ')}`);
}
if (!historique[1][3].includes('156,62') || !historique[1][3].includes('4,80')) {
  throw new Error(`Historique : hausse 2026 inattendue « ${historique[1][3]} »`);
}

// Bulletin : 9 lignes, SNI 1 994,08, IR nul, net 4 192,03.
if (bulletin.length !== 9) throw new Error(`Bulletin : 9 lignes attendues, ${bulletin.length}`);
const ligne = (nom) => bulletin.find((r) => r[0].startsWith(nom));
for (const [nom, valeur] of [
  ['SNI', '1 994,08'],
  ['IR net', '0,00'],
  ['Net à payer', '4 192,03'],
]) {
  const r = ligne(nom);
  if (!r) throw new Error(`Bulletin : ligne « ${nom} » absente`);
  if (norm(r[1]) !== norm(valeur)) {
    throw new Error(`Bulletin : « ${nom} » = « ${r[1]} » au lieu de « ${valeur} »`);
  }
}

// SMAG : 2 lignes, SMIG 17,92 MAD/h et SMAG 97,44 MAD/jour.
if (smag.length !== 2) throw new Error(`SMAG : 2 lignes attendues, ${smag.length}`);
if (!norm(smag[0][2]).includes(norm('17,92')) || !norm(smag[0][2]).includes(norm('3 422,72'))) {
  throw new Error(`SMAG : ligne SMIG inattendue ${smag[0].join(' | ')}`);
}
if (smag[1][0] !== 'SMAG' || !smag[1][2].includes('97,44')) {
  throw new Error(`SMAG : ligne SMAG inattendue ${smag[1].join(' | ')}`);
}

// IR 2026 → 2027 : SNI 1 994,08 → 1 651,81, IR nul, net inchangé.
if (ir2027.length !== 4) throw new Error(`IR 2027 : 4 lignes attendues, ${ir2027.length}`);
const ligneIrr = (nom) => ir2027.find((r) => r[0].startsWith(nom));
const sni = ligneIrr('SNI');
if (!sni || norm(sni[1]) !== norm('1 994,08') || norm(sni[2]) !== norm('1 651,81')) {
  throw new Error(`IR 2027 : SNI inattendu ${sni ? sni.join(' | ') : 'absent'}`);
}
const net = ligneIrr('Net à payer');
if (!net || norm(net[1]) !== norm('4 192,03') || norm(net[2]) !== norm('4 192,03')) {
  throw new Error(`IR 2027 : net inattendu ${net ? net.join(' | ') : 'absent'}`);
}

// 3) Lexique (CONTEXT.md) : SMIG/SMAG, « brut de base », « déduction fiscale ».
const texte = await page.textContent('main');
for (const token of ['SMIG', 'SMAG', 'brut de base', 'déduction fiscale', 'SNI', 'SBI']) {
  if (!texte.includes(token)) throw new Error(`Lexique : « ${token} » absent`);
}
if (texte.includes('retenue fiscale')) throw new Error('Lexique : « retenue fiscale » interdit');
if (texte.includes('palier')) throw new Error('Lexique : « palier » interdit (tranches T1–T5)');

// 4) Maillage sortant (ADR §4) : bandeau simulateur + comparateur + barèmes.
await page.waitForSelector('.bandeau[href="/"]');
for (const href of ['/salaire-net-2027', '/bareme-ir-2026', '/bareme-ir-2027']) {
  await page.waitForSelector(`a[href="${href}"]`);
}
const bandeau = await page.textContent('.bandeau[href="/"]');
if (!bandeau.includes('Calculer')) {
  throw new Error(`Bandeau simulateur : CTA « Calculer » absent (${bandeau})`);
}

// 5) Capture desktop.
await capture(page, 'e2e-smig-desktop-1440.png');

// 6) Responsive mobile 390 : zéro débordement page, tableaux larges confinés
//    dans leur conteneur scrollable, CTA ≥ 44 px.
const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
mob.on('console', (m) => {
  if (m.type() === 'error' && !estBruit(m.text())) erreurs.push(m.text());
});
mob.on('pageerror', (e) => erreurs.push(String(e)));
mob.on('requestfailed', (r) => echecs.push(r.url()));
await mob.goto(URL_SMIG, { waitUntil: 'domcontentloaded' });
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
// Les tables 3 colonnes (montant, historique, SMAG) tiennent à 390 px.
for (const label of ['t-montant', 't-hausse', 't-smag']) {
  const t = check.scrolls.find((s) => s.label === label);
  if (!t) throw new Error(`Tableau ${label} introuvable à 390 px`);
  if (t.dehors > 1) throw new Error(`Tableau ${label} trop large à 390 px : ${t.dehors}px`);
}
if (check.ctaMin < 44) throw new Error(`CTA bandeau < 44 px : ${check.ctaMin}px`);
await capture(mob, 'e2e-smig-mobile-390.png');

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
  'e2e SMIG OK : 5 tableaux (3+2+9+2+4 lignes), oracles centime, SMAG, maillage, 1440/390, console 0 erreur',
);
