// Build 6/7 — e2e de /heures-supplementaires : page outil « HS → net ».
// Vérifie (1) les métadonnées stampées, (2) les 4 tableaux éditoriaux (taux,
// exemple 10 h, bulletin à +25 %, comparaison IR 2027), (3) le calcul vivant
// (10 000 → 5 000, puis zéro heure), (4) le lexique et le maillage, (5) le
// responsive 390 px sans débordement de page, (6) la console sans erreur.
import { chromium } from '@playwright/test';
import { PREVIEW_URL } from './bulletin-ref.mjs';
import { capture } from './helpers.mjs';

const URL_HS = new URL('heures-supplementaires', PREVIEW_URL).href;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.replace(/[\s.,]/g, '');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

// Bruit d'infrastructure connu (même filtre que les autres e2e) : le beacon
// RUM Cloudflare ne passe le CORS qu'au domaine de prod, pas en preview locale.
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

// 1) Chargement + métadonnées stampées.
await page.goto(URL_HS, { waitUntil: 'domcontentloaded' });
await attendre(300);
const titre = await page.title();
console.log('titre:', titre);
if (!titre.includes('Heures supplémentaires Maroc 2026')) {
  throw new Error(`Title HS inattendu : ${titre}`);
}
const canon = await page.getAttribute('link[rel="canonical"]', 'href');
if (canon !== 'https://calculateur-salaire.ma/heures-supplementaires') {
  throw new Error(`Canonical inattendu : ${canon}`);
}
const ogImg = await page.getAttribute('meta[property="og:image"]', 'content');
if (!ogImg || !ogImg.includes('og-heures-supplementaires-1200x630.png')) {
  throw new Error(`og:image absente ou fausse : ${ogImg}`);
}

// 2) Les 4 tableaux éditoriaux : taux, exemple, bulletin, IR 2027.
const tables = await page.$$eval('section.card.editorial table.ledger', (els) =>
  els.map((t) =>
    [...t.querySelectorAll('tbody tr')].map((tr) =>
      [...tr.children].map((td) => td.textContent.trim()),
    ),
  ),
);
console.log('tableaux:', tables.length);
if (tables.length !== 4) {
  throw new Error(`4 tableaux attendus (taux, exemple, bulletin, IR 2027), ${tables.length} trouvés`);
}
const [taux, exemple, bulletin, ir2027] = tables;

// Taux : 4 cas de l'article 201, 65,45 → 104,72 MAD.
if (taux.length !== 4) throw new Error(`Taux : 4 lignes attendues, ${taux.length}`);
for (const [index, valeur] of ['65,45', '78,54', '78,54', '104,72'].entries()) {
  if (norm(taux[index][2]) !== norm(`${valeur} MAD`)) {
    throw new Error(`Taux ligne ${index + 1} : « ${taux[index][2]} » au lieu de « ${valeur} MAD »`);
  }
}

// Exemple : 3 lignes, net avec HS et gain net.
if (exemple.length !== 3) throw new Error(`Exemple : 3 lignes attendues, ${exemple.length}`);
for (const [index, net, gain] of [
  [0, '10 400,53', '+496,89'],
  [1, '10 499,90', '+596,26'],
  [2, '10 698,65', '+795,01'],
]) {
  if (norm(exemple[index][1]) !== norm(net) || norm(exemple[index][2]) !== norm(gain)) {
    throw new Error(`Exemple +${index + 1} : ${exemple[index].join(' | ')}`);
  }
}

// Bulletin : 10 lignes, SNI 7 481,28, IR 744,38, net 10 400,53.
if (bulletin.length !== 10) throw new Error(`Bulletin : 10 lignes attendues, ${bulletin.length}`);
const ligne = (nom) => bulletin.find((r) => r[0].startsWith(nom));
for (const [nom, valeur] of [
  ['Brut total (SBI)', '10 654,50'],
  ['Total gains', '11 654,50'],
  ['CNSS', '−268,80'],
  ['AMO', '−240,79'],
  ['Frais professionnels', '2 663,63'],
  ['SNI', '7 481,28'],
  ['IR net', '−744,38'],
  ['Net à payer', '10 400,53'],
]) {
  const r = ligne(nom);
  if (!r) throw new Error(`Bulletin : ligne « ${nom} » absente`);
  if (norm(r[1]) !== norm(valeur)) {
    throw new Error(`Bulletin : « ${nom} » = « ${r[1]} » au lieu de « ${valeur} »`);
  }
}

// IR 2027 : 4 lignes, net 10 865,93 et gain 519,58.
if (ir2027.length !== 4) throw new Error(`IR 2027 : 4 lignes attendues, ${ir2027.length}`);
const ligneIrr = (nom) => ir2027.find((r) => r[0].startsWith(nom));
const net27 = ligneIrr('Net avec 10 HS');
if (!net27 || norm(net27[2]) !== norm('10 865,93')) {
  throw new Error(`IR 2027 : net inattendu ${net27 ? net27.join(' | ') : 'absent'}`);
}
const gain27 = ligneIrr('Gain net des HS');
if (!gain27 || norm(gain27[2]) !== norm('+519,58')) {
  throw new Error(`IR 2027 : gain inattendu ${gain27 ? gain27.join(' | ') : 'absent'}`);
}

// 3) Outil vivant : le HTML initial rend le cas 10 000 / 10 h à +25 %.
const lire = async (sel) => (await page.textContent(sel)).trim();
const netAvec = await lire('#net-avec');
const netSans = await lire('#net-sans');
const gain = await lire('#gain');
console.log('outil initial:', netAvec, '|', netSans, '|', gain);
if (norm(netAvec) !== norm('10 400,53 MAD') || norm(netSans) !== norm('9 903,64 MAD')) {
  throw new Error(`Outil initial : net avec « ${netAvec} », sans « ${netSans} »`);
}
if (norm(gain) !== norm('+496,89 MAD')) {
  throw new Error(`Outil initial : gain « ${gain} »`);
}
const nbLignesHS = await page.$$eval('#lignes-hs tr', (trs) => trs.length);
const nbLignesBulletin = await page.$$eval('#lignes-bulletin tr', (trs) => trs.length);
if (nbLignesHS !== 5) throw new Error(`Outil : 5 lignes HS attendues (4 cas + total), ${nbLignesHS}`);
if (nbLignesBulletin !== 10) throw new Error(`Outil : 10 lignes de bulletin attendues, ${nbLignesBulletin}`);
const derniere = await page.textContent('#lignes-bulletin tr.net-row td:last-child');
if (norm(derniere) !== norm('10 400,53')) {
  throw new Error(`Outil : net du bulletin « ${derniere} »`);
}

// Capture desktop avant interaction.
await capture(page, 'e2e-heures-supp-desktop-1440.png');

// Brut 5 000 → taux recalculés, net 5 968,24 et gain 305,24.
await page.fill('#brut', '5000');
await attendre(120);
if (norm(await lire('#net-avec')) !== norm('5 968,24 MAD')) {
  throw new Error(`Brut 5 000 : net avec « ${await lire('#net-avec')} »`);
}
if (norm(await lire('#gain')) !== norm('+305,24 MAD')) {
  throw new Error(`Brut 5 000 : gain « ${await lire('#gain')} »`);
}
const taux25 = await lire('#taux-jour25');
if (!taux25.includes('32,73')) {
  throw new Error(`Brut 5 000 : taux +25 % « ${taux25} » (32,73 attendu)`);
}

// Zéro heure → le net avec HS rejoint le net sans HS, gain nul.
await page.fill('#hs-jour25', '0');
await attendre(120);
const netZero = await lire('#net-avec');
const sansZero = await lire('#net-sans');
if (norm(netZero) !== norm(sansZero) || norm(netZero) !== norm('5 663,00 MAD')) {
  throw new Error(`Zéro heure : net avec « ${netZero} », sans « ${sansZero} »`);
}
if (norm(await lire('#gain')) !== norm('0,00 MAD')) {
  throw new Error(`Zéro heure : gain « ${await lire('#gain')} »`);
}

// 4) Lexique (CONTEXT.md) + maillage sortant.
const texte = await page.textContent('body');
for (const token of ['brut de base', 'déduction fiscale', 'SBI', 'SNI', 'article 201']) {
  if (!texte.includes(token)) throw new Error(`Lexique : « ${token} » absent`);
}
if (texte.includes('retenue fiscale')) throw new Error('Lexique : « retenue fiscale » interdit');
if (texte.includes('palier')) throw new Error('Lexique : « palier » interdit');
await page.waitForSelector('.bandeau[href="/"]');
for (const href of ['/salaire-net-2027', '/bareme-ir-2026', '/smig-maroc']) {
  await page.waitForSelector(`a[href="${href}"]`);
}

// 5) Mobile 390 : zéro débordement page, tableaux confinés, CTA ≥ 44 px.
const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
mob.on('console', (m) => {
  if (m.type() === 'error' && !estBruit(m.text())) erreurs.push(m.text());
});
mob.on('pageerror', (e) => erreurs.push(String(e)));
mob.on('requestfailed', (r) => echecs.push(r.url()));
await mob.goto(URL_HS, { waitUntil: 'domcontentloaded' });
await attendre(300);
const check = await mob.evaluate(() => {
  const scrolls = [...document.querySelectorAll('.table-scroll')].map((sc) => ({
    label: sc.getAttribute('aria-labelledby') ?? sc.getAttribute('aria-label') ?? '',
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
// Tables à 2 colonnes (exemple, bulletin, IR 2027) : elles tiennent à 390 px.
for (const label of ['t-exemple', 't-bulletin', 't-2027']) {
  const t = check.scrolls.find((s) => s.label === label);
  if (!t) throw new Error(`Tableau ${label} introuvable à 390 px`);
  if (t.dehors > 1) throw new Error(`Tableau ${label} trop large à 390 px : ${t.dehors}px`);
}
if (check.ctaMin < 44) throw new Error(`CTA bandeau < 44 px : ${check.ctaMin}px`);
await capture(mob, 'e2e-heures-supp-mobile-390.png');

if (erreurs.length) {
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
  'e2e HS OK : 4 tableaux (4+3+10+4 lignes), outil vivant 10 000 → 5 000 → 0 h, centime, maillage, 1440/390, console 0 erreur',
);
