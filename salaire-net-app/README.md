# Calculateur Salaire Brut/Net — Maroc (IR 2026 · comparateur PLF 2027)

SPA frontend-only (Vite + TypeScript vanilla, zéro backend) : brut mensuel →
net mensuel et annuel selon les règles marocaines (IR, CNSS, AMO, CIMR, frais
professionnels, foyer fiscal 600/pers.). Les règles vivent dans le code :
barèmes en données (`src/baremes.ts`), moteur pur (`src/calcul.ts`), verrou
golden tests (`tests/baremes-2027.test.ts`, `tests/calcul.test.ts`).

**5 pages** (build multi-pages) :

- `/` — simulateur IR 2026 (barèmes en vigueur)
- `/salaire-net-2027` — comparateur 2027+ vs 2026 (chips 2027–2031, badge
  « projet non voté » tant que le PLF n'est pas promulgué)
- `/salaire-net-8000` — guide « bulletin renforcé » : quel brut pour 8 000 MAD net
- `/salaire-net-10000` — guide « bulletin inversé » : quel brut pour 10 000 MAD net
- `/bareme-ir-2026` — page de référence : barème IR 2026 (6 tranches mensuelles
  et annuelles, somme à déduire, frais professionnels, exemples calculés)

Production : https://calculateur-salaire.ma/
(déploiement auto Cloudflare **Workers Builds** à chaque push sur `master` :
`npm run build` puis `npx wrangler deploy` — wrangler est **épinglé** en
devDependency et la config de déploiement vit dans
[`wrangler.jsonc`](wrangler.jsonc), qui sert `dist/` tel quel en assets statiques).

## Commandes

- `npm run dev` — serveur de développement (http://localhost:5173/)
- `npm run chiffres` / `chiffres-10000` / `chiffres-bareme-2026` — re-vérifient
  les oracles moteur (≤ 0,02 MAD) et stampent les régions `CHIFFRES` des pages
  guides (bloquants : un écart arrête le build)
- `npm run seo` — régénère head/FAQ/footer + bandeaux des **5 pages**
  (`index.html`, `salaire-net-2027.html`, `salaire-net-8000.html`,
  `salaire-net-10000.html`, `bareme-ir-2026.html`), `robots.txt`,
  `sitemap.xml` (5 URL) depuis `scripts/site.mjs` (source unique, dont le domaine)
- `npm run og` — régénère les 5 images OG 1200×630 (Chromium)
- `npm run build` — `chiffres` ×3 + `seo` + `tsc` + build Vite multi-pages (`dist/`)
- `npx vitest run` — tests unitaires (`tests/*.test.ts`, dont les golden
  barèmes 2026–2031 et les contrôles de la source unique SEO)
- `node tests/e2e.mjs` / `node tests/e2e-responsive.mjs` /
  `node tests/e2e-comparateur.mjs` / `node tests/e2e-salaire8000.mjs` /
  `node tests/e2e-salaire10000.mjs` / `node tests/e2e-bareme-2026.mjs` —
  Playwright (nécessite `npm run preview -- --port 4173` au préalable)

## Structure

- `src/baremes.ts` — **registre multi-années `BAREMES` 2026–2031** (IR mensuel +
  annuel + FP par année, `statut: 'en-vigueur' | 'projet'`, défaut = dernière
  année en vigueur) + constantes partagées (CNSS, AMO, CIMR, Famille, SMIG)
- `src/calcul.ts` — moteur pur : `calcMensuel(annee)`, `assiettes` (bases),
  `impotTranche` (IR par tranche), `fraisPro` (FP générique par tranches),
  `lignesPaie` + `lignesComparateur` (modèles des bulletins), `Avertissement`
  (codes smig/cimr-fiscal/fp-plafonne)
- `src/comparateur.ts` — adaptateur de la page comparateur (pattern `main.ts`)
- `src/salaire8000.ts` / `src/salaire10000.ts` — adapters des guides F6 (count-up)
- `src/baremeIr2026.ts` — entrée CSS seule de la page barème (aucun JS de calcul)
- `src/avertissements.ts` — formatage français partagé des avertissements
- `src/main.ts` — adapter de rendu et libellés de la page principale
- `src/format.ts` — formatage français unique (`mad/montant/pct/court/entier`)
- `scripts/site.mjs` — source unique SEO des 5 pages (métadonnées, FAQ, maillage, bandeaux)
- `scripts/seo.mjs` + `scripts/og.mjs` — stamping SEO idempotent 5 pages, images OG
- `scripts/chiffres-*.mjs` — oracles moteur + stamping `CHIFFRES` des pages guides
- `tests/baremes-2027.test.ts` — golden tests du registre (vecteurs exacts,
  frontières de tranches, plafonds FP, écart-net = −écart-IR)

## Mise à jour PLF — procédure

Le PLF 2027 (projet de loi n° 60-26) n'est **pas voté** au 27/10/2026. Jalons de
re-vérification : **vote du Parlement** (~19/11–17/12/2026) ·
**publication au Bulletin officiel** (fin décembre) · **01/01/2027** — plus
re-vérification à la demande si un amendement médiatisé touche les salaires.

À chaque jalon, tout passe par les **données** (pas de mécanisme parallèle) :

1. **`src/baremes.ts`** — vérifier/amender le millésime concerné (tranches IR,
   déductions, FP). Les déductions doivent vérifier
   `ded(n+1) = ded(n) + au(n)·(τ(n+1)−τ(n))` (controle testé). Une fois le texte
   promulgué au BO : `statut: 'projet'` → `'en-vigueur'` (le badge et le défaut
   du moteur suivent automatiquement).
2. **Golden tests** — `npx vitest run` : mettre à jour les vecteurs attendus si
   amendés (`tests/baremes-2027.test.ts`). Les millésimes 2028–2030 restent
   « dérivées » (bornes + taux confirmés, déductions calculées) jusqu'à
   confirmation au vote/BO.
3. **SEO** — `DATE_MAJ` est calculée au build (`scripts/site.mjs`) : rien à
   éditer, elle alimente le bandeau, le lastmod sitemap et le dateModified
   JSON-LD. Réécrire les FAQ concernées
   (`FAQ_COMPARATEUR` : « Le PLF 2027 est-il voté ? » bascule à la promulgation),
   puis `npm run seo`.
4. **`npm run og`** si un titre/millésime change, puis `npm run build` et
   re-vérification navigateur (`npm run preview -- --port 4173`).

## Conventions

- Règles de calcul : **données d'abord** (`src/baremes.ts`) + golden tests —
  tout amendement fiscal passe par là, jamais dans les adaptateurs UI.
- Montants : moteur pur + tests vitest avant UI. Pas de backend.
- Arrondi : `round2` par ligne (paie réelle) — le comparateur suit le moteur.
- CSS : `@layer base, composants, responsive, print, motion`.
