// ADR 0002 — accueil millésimé : sélecteur 2026/2027, oracles moteur.
// Profil courant : panier 500 + transport 500, AMO, sans CIMR/charges/ancienneté.
import { capture, ouvrirCalculateur } from './helpers.mjs';

const { browser, page } = await ouvrirCalculateur();

const texte = async (sel) => (await page.textContent(sel)).replace(/[\s.]/g, '');
const attr = (sel, name) => page.getAttribute(sel, name);
const visible = (sel) => page.isVisible(sel);

// 1) Défaut = ANNEE_COURANTE (2026) : libellés, stamp, note masquée.
if ((await texte('#lf-annee')) !== 'LF2026') throw new Error('lf-annee par défaut');
if ((await texte('#stamp-ir')) !== 'IR2026') throw new Error('stamp-ir par défaut');
if ((await texte('#stamp-tranches')) !== '6tranches') throw new Error('tranches par défaut');
if (await visible('#note-annee')) throw new Error('note 2027 visible au chargement');
if ((await attr('[data-annee="2026"]', 'aria-pressed')) !== 'true') throw new Error('2026 non actif');
if ((await attr('[data-annee="2027"]', 'aria-pressed')) !== 'false') throw new Error('2027 actif par défaut');

// 2) Oracle 2026 à 10 000 brut.
await page.fill('#brut', '10000');
await page.waitForTimeout(300);
if (!(await texte('#net-mois')).includes('9903,64')) {
  throw new Error(`net 2026: ${await page.textContent('#net-mois')}`);
}

// 3) Bascule 2027 : oracle +442,71, stamp PLF, 5 tranches, note visible.
await page.click('[data-annee="2027"]');
await page.waitForTimeout(300);
if (!(await texte('#net-mois')).includes('10346,35')) {
  throw new Error(`net 2027: ${await page.textContent('#net-mois')}`);
}
if ((await texte('#lf-annee')) !== 'PLF2027') throw new Error('lf-annee 2027');
if ((await texte('#stamp-ir')) !== 'IR2027') throw new Error('stamp-ir 2027');
if ((await texte('#stamp-tranches')) !== '5tranches') throw new Error('tranches 2027');
if (!(await visible('#note-annee'))) throw new Error('note 2027 masquée');
const lien = await attr('#note-annee a', 'href');
if (lien !== '/bareme-ir-2027') throw new Error(`lien note: ${lien}`);
if ((await attr('[data-annee="2027"]', 'aria-pressed')) !== 'true') throw new Error('2027 non actif');

await capture(page, 'e2e-home-millesimee-desktop.png');

// 4) Retour 2026 : bulletin et note reviennent à l'état initial.
await page.click('[data-annee="2026"]');
await page.waitForTimeout(300);
if (!(await texte('#net-mois')).includes('9903,64')) throw new Error('retour 2026');
if (await visible('#note-annee')) throw new Error('note 2027 toujours visible');

// 5) Au SMIG, les deux millésimes donnent le même net (IR nul) : le sélecteur
//    ne touche pas aux entrées, seulement au barème appliqué.
await page.fill('#brut', '3422.72');
await page.click('[data-annee="2027"]');
await page.waitForTimeout(300);
if (!(await texte('#net-mois')).includes('4192,03')) {
  throw new Error(`SMIG 2027: ${await page.textContent('#net-mois')}`);
}

// 6) Mobile 390 : sélecteur utilisable, aucun débordement horizontal.
await page.setViewportSize({ width: 390, height: 844 });
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(300);
await page.click('[data-annee="2027"]');
await page.waitForTimeout(300);
const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
if (scroll > 390) throw new Error(`scrollWidth ${scroll} > 390`);
await capture(page, 'e2e-home-millesimee-mobile.png');

await browser.close();
console.log('E2E HOME MILLÉSIMÉE OK');
