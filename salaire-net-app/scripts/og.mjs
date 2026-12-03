// Génère public/og-*-1200x630.png via Chromium (Playwright) — I3 (5 pages)
// + Builds 1/7 → 5/7 (tickets 09, 10, 12, 13, 14). `npm run og` — relancer après changement de titre
// ou de millésime. Textes issus de scripts/site.mjs (source unique, D3) :
// ANNEE / ANNEE_CIBLE ; titres d'affichage = présentation visuelle (comme
// « 6 tranches »), les meta OG réelles restent stampées par seo.mjs.
import { chromium } from '@playwright/test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ANNEE, ANNEE_CIBLE } from './site.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const CSS = `
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; font-family: Inter, Arial, sans-serif;
    background: #faf7f0; color: #1a2e28; display: flex; }
  .left { flex: 1; padding: 90px 0 90px 90px; display: flex; flex-direction: column; justify-content: center; }
  .eyebrow { font-family: 'IBM Plex Mono', monospace; font-size: 26px; letter-spacing: 4px;
    text-transform: uppercase; color: #0e6b4a; margin-bottom: 24px; }
  h1 { font-family: Fraunces, Georgia, serif; font-size: 104px; line-height: 1.02; letter-spacing: -1px; }
  .compact h1 { font-size: 84px; }
  .sub { font-size: 34px; color: #3d534c; margin-top: 28px; }
  .right { width: 380px; background: #0e6b4a; color: #faf7f0; display: flex;
    flex-direction: column; align-items: center; justify-content: center; gap: 18px; }
  .badge { font-family: 'IBM Plex Mono', monospace; font-size: 30px; letter-spacing: 3px; }
  .big { font-family: Fraunces, Georgia, serif; font-size: 64px; }
`;

const page = (left, right, classe = '') => `<!doctype html>
<html lang="fr"><head><meta charset="utf-8" />
<link href="https://fonts.googleapis.com/css2?family=Fraunces:wght@700&family=Inter:wght@400;600&family=IBM+Plex+Mono:wght@500&display=swap" rel="stylesheet" />
<style>${CSS}</style></head>
<body class="${classe}">
  <div class="left">
    <p class="eyebrow">${left.eyebrow}</p>
    <h1>${left.titre}</h1>
    <p class="sub">${left.sub}</p>
  </div>
  <div class="right">
${right.map((b) => `    <p class="${b.cls}">${b.text}</p>`).join('\n')}
  </div>
</body></html>`;

const IMAGES = [
  {
    nom: 'og-calculateur-1200x630.png',
    html: page(
      {
        eyebrow: `Bulletin de paie · Maroc · LF ${ANNEE}`,
        titre: 'Calculateur du Salaire Brut/Net Maroc',
        sub: `Simulateur IR ${ANNEE} · CNSS · AMO · CIMR — gratuit, 100 % local`,
      },
      [
        { cls: 'badge', text: `IR ${ANNEE}` },
        { cls: 'big', text: '6 tranches' },
      ],
    ),
  },
  {
    nom: 'og-comparateur-1200x630.png',
    html: page(
      {
        eyebrow: `Comparateur · Maroc · PLF ${ANNEE_CIBLE} (projet)`,
        titre: `Salaire net ${ANNEE_CIBLE} vs ${ANNEE}`,
        sub: `Barèmes IR du PLF ${ANNEE_CIBLE} · écart mensuel et annuel — gratuit, 100 % local`,
      },
      [
        { cls: 'badge', text: `${ANNEE} ↔ ${ANNEE_CIBLE}` },
        { cls: 'big', text: '+500' },
        { cls: 'badge', text: 'MAD/mois max' },
      ],
    ),
  },
  {
    // Build 1/7 (ticket 09) — F6 « Quel brut pour 8 000 MAD de net ? ».
    nom: 'og-salaire-net-8000-1200x630.png',
    html: page(
      {
        eyebrow: `Bulletin inversé · Maroc · LF ${ANNEE}`,
        titre: 'Salaire net 8 000 MAD : quel brut ?',
        sub: `Bulletin à l'envers calculé au centime — CNSS, AMO, IR ligne à ligne · gratuit, 100 % local`,
      },
      [
        { cls: 'badge', text: 'Net voulu' },
        { cls: 'big', text: '8 000' },
        { cls: 'badge', text: 'MAD/mois' },
      ],
      'compact',
    ),
  },
  {
    // Build 2/7 (ticket 10) — F6 « Quel brut pour 10 000 MAD de net ? ».
    nom: 'og-salaire-net-10000-1200x630.png',
    html: page(
      {
        eyebrow: `Bulletin inversé · Maroc · LF ${ANNEE}`,
        titre: 'Salaire net 10 000 MAD : quel brut ?',
        sub: `Bulletin à l'envers calculé au centime — CNSS, AMO, IR ligne à ligne · gratuit, 100 % local`,
      },
      [
        { cls: 'badge', text: 'Net voulu' },
        { cls: 'big', text: '10 000' },
        { cls: 'badge', text: 'MAD/mois' },
      ],
      'compact',
    ),
  },
  {
    // Build 3/7 (ticket 12) — F2 « Barème IR 2026 ».
    nom: 'og-bareme-ir-2026-1200x630.png',
    html: page(
      {
        eyebrow: `Barème IR · Maroc · LF ${ANNEE}`,
        titre: 'Barème IR 2026',
        sub: `6 tranches mensuelles et annuelles · somme à déduire · frais professionnels 35 %/25 %`,
      },
      [
        { cls: 'badge', text: 'T1 → T6' },
        { cls: 'big', text: '37 %' },
        { cls: 'badge', text: 'taux marginal' },
      ],
      'compact',
    ),
  },
  {
    // Build 4/7 (ticket 13) — F2 « Barème IR 2027 » (PLF 60-26, projet).
    nom: 'og-bareme-ir-2027-1200x630.png',
    html: page(
      {
        eyebrow: `Barème IR · Maroc · PLF ${ANNEE_CIBLE} (projet)`,
        titre: 'Barème IR 2027',
        sub: `5 tranches mensuelles et annuelles · somme à déduire · frais professionnels 45 %`,
      },
      [
        { cls: 'badge', text: 'T1 → T5' },
        { cls: 'big', text: '37 %' },
        { cls: 'badge', text: 'taux marginal' },
      ],
      'compact',
    ),
  },
  {
    // Build 5/7 (ticket 14) — F3 « SMIG Maroc » (URL evergreen).
    nom: 'og-smig-maroc-1200x630.png',
    html: page(
      {
        eyebrow: `SMIG · Maroc · LF ${ANNEE}`,
        titre: 'SMIG Maroc 2026',
        sub: `17,92 MAD/heure · 3 422,72 MAD/mois · le net à payer calculé au centime`,
      },
      [
        { cls: 'badge', text: 'SMIG' },
        { cls: 'big', text: '3 422,72' },
        { cls: 'badge', text: 'MAD/mois' },
      ],
      'compact',
    ),
  },
  {
    // Build 6/7 — F4 « Heures supplémentaires » (art. 201-202, outil HS → net).
    nom: 'og-heures-supplementaires-1200x630.png',
    html: page(
      {
        eyebrow: `Heures supplémentaires · Maroc · Code du travail`,
        titre: 'Heures supplémentaires',
        sub: `+25 % à +100 % · taux horaire sur 191 h · le net à payer calculé au centime`,
      },
      [
        { cls: 'badge', text: 'Article 201' },
        { cls: 'big', text: '+25 → 100 %' },
        { cls: 'badge', text: 'net calculé' },
      ],
      'compact',
    ),
  },
  {
    // Build 7/7 — hub « Guides » : 8 pages listées, chiffre d'accroche moteur.
    nom: 'og-guides-1200x630.png',
    html: page(
      {
        eyebrow: `Guides · Maroc · ${ANNEE}`,
        titre: 'Guides salaire et IR',
        sub: `10 000 MAD brut → 9 903,64 MAD net · SMIG · barèmes · heures supplémentaires`,
      },
      [
        { cls: 'badge', text: '8 pages' },
        { cls: 'big', text: '9 903,64' },
        { cls: 'badge', text: 'MAD net' },
      ],
      'compact',
    ),
  },
];

const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const img of IMAGES) {
  await tab.setContent(img.html, { waitUntil: 'networkidle' });
  await tab.screenshot({ path: join(ROOT, 'public', img.nom) });
}
await browser.close();
console.log(`OG OK : ${IMAGES.map((i) => `public/${i.nom}`).join(', ')}`);
