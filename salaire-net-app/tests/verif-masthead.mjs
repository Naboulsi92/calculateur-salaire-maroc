// Vérification homogénéité des en-têtes home/comparateur + sélecteur (02/11).
// Fait partie du harnais e2e : le sélecteur et la structure du masthead sont
// désormais une garantie visuelle, pas un détail du moment.
import { chromium } from '@playwright/test';
import { PREVIEW_URL } from './bulletin-ref.mjs';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

async function mesure(url) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  // L'eyebrake d'accueil contient « LF <année> » injecté par le JS : sans ce
  // délai, la mesure prend l'eyebrake vide → hauteur d'en-tête fausse (4 px).
  await page.waitForFunction(
    () => !document.querySelector('#lf-annee') || document.querySelector('#lf-annee').textContent.trim().length > 2,
    null,
    { timeout: 5000 },
  );
  // Le tampon (« 6 tranches », « PLF 2027 ») est rempli par le JS : la
  // hauteur du masthead ne se stabilise qu'après. On attend d'abord les
  // polices (sans quoi un H1 mesuré en Georgia de secours peut compter une
  // ligne de plus), puis la stabilisation (sinon ±3 px).
  await page.evaluate(() => document.fonts.ready);
  let stable = 0;
  let dernier = 0;
  for (let i = 0; i < 20 && stable < 3; i++) {
    await page.waitForTimeout(100);
    const h = await page.evaluate(() =>
      Math.round(document.querySelector('.masthead').getBoundingClientRect().height));
    stable = h === dernier ? stable + 1 : 0;
    dernier = h;
  }
  return page.evaluate(() => {
    const pills = [...document.querySelectorAll('.seg-nav a')].map((a) =>
      Math.round(a.getBoundingClientRect().width),
    );
    const droite = Math.round(document.querySelector('.masthead-droite').getBoundingClientRect().width);
    const mast = Math.round(document.querySelector('.masthead').getBoundingClientRect().height);
    const courant = document.querySelector('.seg-nav a[aria-current="page"]')?.textContent.trim();
    // Le sélecteur doit coller au bord droit de la page (aligné avec le
    // tampon), demande utilisateur 02/11.
    const nav = document.querySelector('.seg-nav').getBoundingClientRect();
    const stamp = document.querySelector('.stamp').getBoundingClientRect();
    const aligneDroite = Math.abs(stamp.right - nav.right) <= 2;
    return { pills, droite, mast, courant, aligneDroite };
  });
}

const home = await mesure(PREVIEW_URL);
const comp = await mesure(new URL('salaire-net-2027', PREVIEW_URL).href);
// Build 1/7 + 2/7 (tickets 09/10) + 3/7 (ticket 12) + 4/7 (ticket 13) : les
// pages F6 et F2 rejoignent la garantie visuelle. Guide : aucun de ses outils
// n'est « courant » (le sélecteur ne marque jamais la page hébergée).
const p8000 = await mesure(new URL('salaire-net-8000', PREVIEW_URL).href);
const p10000 = await mesure(new URL('salaire-net-10000', PREVIEW_URL).href);
const pBareme = await mesure(new URL('bareme-ir-2026', PREVIEW_URL).href);
const pBareme2027 = await mesure(new URL('bareme-ir-2027', PREVIEW_URL).href);
const pSmig = await mesure(new URL('smig-maroc', PREVIEW_URL).href);
const pHs = await mesure(new URL('heures-supplementaires', PREVIEW_URL).href);
const pHub = await mesure(new URL('guides', PREVIEW_URL).href);
const guides = [p8000, p10000, pBareme, pBareme2027, pSmig, pHs];

const memesPills =
  home.pills[0] === home.pills[1] &&
  comp.pills[0] === comp.pills[1] &&
  guides.every((g) => g.pills[0] === g.pills[1]) &&
  pHub.pills[0] === pHub.pills[1];
const memePaire =
  home.pills.join() === comp.pills.join() &&
  guides.every((g) => g.pills.join() === home.pills.join()) &&
  pHub.pills.join() === home.pills.join();
if (!memesPills) throw new Error(`pills inégales home=${home.pills} comp=${comp.pills} 8000=${p8000.pills} 10000=${p10000.pills} bareme=${pBareme.pills} bareme2027=${pBareme2027.pills} smig=${pSmig.pills} hs=${pHs.pills} hub=${pHub.pills}`);
if (!memePaire) throw new Error(`trio de pills différent entre pages: home=${home.pills} comp=${comp.pills} 8000=${p8000.pills} 10000=${p10000.pills} bareme=${pBareme.pills} bareme2027=${pBareme2027.pills} smig=${pSmig.pills} hs=${pHs.pills} hub=${pHub.pills}`);
if ([home, comp, pHub].some((p) => p.pills.length !== 3)) {
  throw new Error(`3 pills attendues : home=${home.pills} comp=${comp.pills} hub=${pHub.pills}`);
}
if (home.pills.some((w) => w !== home.pills[0])) {
  throw new Error(`pills de largeurs inégales : ${home.pills.join(',')}`);
}
if (home.droite !== comp.droite || guides.some((g) => home.droite !== g.droite) || home.droite !== pHub.droite)
  throw new Error(`colonne droite hétérogène: home=${home.droite} comp=${comp.droite} 8000=${p8000.droite} 10000=${p10000.droite} bareme=${pBareme.droite} bareme2027=${pBareme2027.droite} smig=${pSmig.droite} hs=${pHs.droite} hub=${pHub.droite}`);
// Tolérance 1 px : « LF » est injecté par le JS (id=lf-annee), la première
// mesure domcontentloaded peut donc voir l'eyebrake home avant remplissage.
if (Math.abs(home.mast - comp.mast) > 1) throw new Error(`hauteur d'en-tête hétérogène: home=${home.mast} comp=${comp.mast}`);
for (const g of guides) {
  if (Math.abs(home.mast - g.mast) > 1)
    throw new Error(`hauteur d'en-tête hétérogène: home=${home.mast} guide=${g.mast}`);
}
if (Math.abs(home.mast - pHub.mast) > 1)
  throw new Error(`hauteur d'en-tête hétérogène: home=${home.mast} hub=${pHub.mast}`);
if (!home.courant || !comp.courant || home.courant === comp.courant)
  throw new Error(`onglet actif manquant ou identique: home="${home.courant}" comp="${comp.courant}"`);
for (const g of guides) {
  if (g.courant)
    throw new Error(`les pages guide ne doivent pas marquer d'onglet courant: "${g.courant}"`);
}
if (!pHub.courant || !pHub.courant.includes('Guides')) {
  throw new Error(`le hub doit marquer la pill Guides courante: "${pHub.courant}"`);
}

// Le texte du plus long libellé ne doit jamais être coupé (172px ≥ intrinsic).
const deborde = await page.evaluate(() => {
  const a = document.querySelector('.seg-nav a');
  return a.scrollWidth > a.clientWidth + 1;
});
if (deborde) throw new Error('libellé de pill tronqué');
if (!home.aligneDroite || !comp.aligneDroite || guides.some((g) => !g.aligneDroite) || !pHub.aligneDroite)
  throw new Error(`sélecteur non aligné avec le tampon: home=${home.aligneDroite} comp=${comp.aligneDroite} 8000=${p8000.aligneDroite} 10000=${p10000.aligneDroite} bareme=${pBareme.aligneDroite} bareme2027=${pBareme2027.aligneDroite} smig=${pSmig.aligneDroite} hs=${pHs.aligneDroite} hub=${pHub.aligneDroite}`);

await browser.close();
console.log('MASTHEAD OK', JSON.stringify({ home, comp, p8000, p10000, pBareme, pBareme2027, pSmig, pHs, pHub }));
