# Calculateur Salaire Brut/Net — Maroc (IR 2026 · comparateur et barème PLF 2027)

SPA frontend-only (Vite + TypeScript vanilla, zéro backend) : brut mensuel →
net mensuel et annuel selon les règles marocaines (IR, CNSS, AMO, CIMR, frais
professionnels, foyer fiscal 600/pers.). Les règles vivent dans le code :
barèmes en données (`src/baremes.ts`), moteur pur (`src/calcul.ts`), verrou
golden tests (`tests/baremes-2027.test.ts`, `tests/calcul.test.ts`).

**9 pages** (build multi-pages) :

- `/` — simulateur IR 2026 (barèmes en vigueur) + **sélecteur 2026/2027** :
  le mode 2027 applique le barème du PLF (note « non voté »), le défaut suit
  `ANNEE_COURANTE` (dernière année en vigueur) — ADR 0002, aucun changement
  de moteur, aucune inversion d'URL avec le comparateur
- `/salaire-net-2027` — comparateur 2027+ vs 2026 (chips 2027–2031, badge
  « projet non voté » tant que le PLF n'est pas promulgué)
- `/salaire-net-8000` — guide « bulletin renforcé » : quel brut pour 8 000 MAD net
- `/salaire-net-10000` — guide « bulletin inversé » : quel brut pour 10 000 MAD net
- `/bareme-ir-2026` — page de référence : barème IR 2026 (6 tranches mensuelles
  et annuelles, somme à déduire, frais professionnels, exemples calculés)
- `/bareme-ir-2027` — barème IR 2027 du PLF n° 60-26 (5 tranches mensuelles et
  annuelles, FP 45 %, comparaison 2026 → 2027, exemples) — **projet non voté**
- `/smig-maroc` — page evergreen : SMIG 2026 (17,92 MAD/h, 3 422,72 MAD/mois,
  décret 2.25.983), hausse 2025 → 2026, net au SMIG calculé, SMIG/SMAG
- `/heures-supplementaires` — outil HS → net : quatre majorations de l'article
  201 (25 / 50 / 50 / 100 %), taux horaire sur 191 h, HS cotisables et
  imposables, bulletin et comparaison IR 2027
- `/guides` — hub : une ligne par outil et par guide (8 pages), chiffre
  d'accroche moteur ; porte la 3ᵉ pill « Guides » du sélecteur

Production : https://calculateur-salaire.ma/
(déploiement auto Cloudflare **Workers Builds** à chaque push sur `master` :
`npm run build` puis `npx wrangler deploy` — wrangler est **épinglé** en
devDependency et la config de déploiement vit dans
[`wrangler.jsonc`](wrangler.jsonc), qui sert `dist/` tel quel en assets statiques).

## Commandes

- `npm run dev` — serveur de développement (http://localhost:5173/)
- `npm run chiffres` / `chiffres-10000` / `chiffres-bareme-2026` /
  `chiffres-bareme-2027` / `chiffres-smig` / `chiffres-heures-supp` /
  `chiffres-guides` — re-vérifient les oracles moteur (≤ 0,02 MAD) et stampent
  les régions `CHIFFRES` des pages guides, barèmes, SMIG, heures
  supplémentaires et du hub (bloquants : un écart arrête le build ; le script
  2027 exige `statut: 'projet'`, le script SMIG exige
  `SMIG_ANNEE === ANNEE`, le script du hub vérifie les 8 liens)
- `npm run seo` — régénère head/FAQ/footer + bandeaux des **9 pages**
  (`index.html`, `salaire-net-2027.html`, `salaire-net-8000.html`,
  `salaire-net-10000.html`, `bareme-ir-2026.html`, `bareme-ir-2027.html`,
  `smig-maroc.html`, `heures-supplementaires.html`, `guides.html`),
  `robots.txt`, `sitemap.xml` (9 URL) depuis `scripts/site.mjs` (source
  unique, dont le domaine)
- `npm run og` — régénère les 9 images OG 1200×630 (Chromium)
- `npm run build` — `chiffres` ×7 + `seo` + `tsc` + build Vite multi-pages (`dist/`)
- `npx vitest run` — tests unitaires (`tests/*.test.ts`, dont les golden
  barèmes 2026–2031 et les contrôles de la source unique SEO)
- `node tests/e2e.mjs` / `node tests/e2e-responsive.mjs` /
  `node tests/e2e-comparateur.mjs` / `node tests/e2e-salaire8000.mjs` /
  `node tests/e2e-salaire10000.mjs` / `node tests/e2e-bareme-2026.mjs` /
  `node tests/e2e-bareme-2027.mjs` / `node tests/e2e-smig.mjs` /
  `node tests/e2e-heures-supp.mjs` / `node tests/e2e-guides.mjs` — Playwright
  (nécessite `npm run preview -- --port 4173` au préalable)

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
- `src/baremeIr2026.ts` / `src/baremeIr2027.ts` / `src/smig.ts` / `src/guides.ts`
  — entrées CSS seules des pages barème, SMIG et hub (aucun JS de calcul)
- `src/heuresSupp.ts` — logique pure des heures supplémentaires (art. 201-202) :
  taux horaire sur 191 h, quatre majorations, HS ajoutées au brut puis passées
  au moteur de paie inchangé
- `src/heuresSuppPage.ts` — adapter de l'outil `/heures-supplementaires`
  (calcul en direct, aucun chiffre métier dupliqué)
- `src/avertissements.ts` — formatage français partagé des avertissements
- `src/main.ts` — adapter de rendu et libellés de la page principale
- `src/format.ts` — formatage français unique (`mad/montant/pct/court/entier`)
- `scripts/site.mjs` — source unique SEO des 9 pages (métadonnées, FAQ, maillage, bandeaux)
- `scripts/seo.mjs` + `scripts/og.mjs` — stamping SEO idempotent 9 pages, images OG
- `scripts/chiffres-*.mjs` — oracles moteur + stamping `CHIFFRES` des pages guides,
  barèmes, SMIG, heures supplémentaires et hub (dont le garde-fou de statut 2027,
  le garde-fou d'année SMIG et le garde-fou constitutionnel HS 191 h / art. 201)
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

### Bascule vote / BO — page `/bareme-ir-2027`

Tant que le PLF n'est pas publié, `BAREMES[2027].statut` reste `'projet'` et le
script de chiffres **refuse de builder** si le statut change sans que la page
suive. À la promulgation (vote + publication au Bulletin officiel), dans cet
ordre :

1. `src/baremes.ts` — `2027.statut: 'projet'` → `'en-vigueur'` (puis vérifier
   les bornes/taux réellement publiés, pas seulement le PLF).
2. `scripts/chiffres-bareme-2027.mjs` — passer le garde-fou à `'en-vigueur'`
   (le message d'erreur cite cette checklist) et conserver les oracles.
3. `bareme-ir-2027.html` — eyebrow « PLF 2027 (projet) » → « LF 2027 », tampon
   « PLF » → « LF 2027 », supprimer le bandeau `banner-projet` (ou le remplacer
   par une note « en vigueur depuis le BO du … ») ; retirer la mention
   « indicatifs, susceptibles d'amendements ».
4. `scripts/site.mjs` — `PAGE_BAREME_2027.titre` (retirer « (PLF) »),
   `description`, `ogDescription`, `nomApp`, la FAQ « Le barème IR 2027 est-il
   déjà en vigueur ? » et les textes du footer (`FOOT_BAREME_2027`).
5. `scripts/seo.mjs` — ne plus stamper `SEO:PROJET` sur cette page (ou stamper
   la note de publication) ; garder la région pour l'idempotence.
6. `tests/site.test.ts` — mettre à jour l'assertion `BAREMES[2027].statut` et le
   test « statut projet verrouillé » (le renommer « statut publié ») ; vérifier
   que le mot « projet » a disparu du titre et du bandeau.
7. `npm run og` (titre OG), `npm run build`, `npx vitest run`, puis
   `npm run preview -- --port 4173` + `npm run test:e2e`.

### Mise à jour annuelle du SMIG — page `/smig-maroc`

L'URL est evergreen (ADR 0001 : pas de page par millésime). Au 1<sup>er</sup>
janvier, quand un décret revalorise le SMIG :

1. `src/baremes.ts` — `SMIG_MENSUEL` et `SMIG_ANNEE` (source unique : le
   simulateur et l'avertissement « brut < SMIG » suivent automatiquement).
2. `scripts/chiffres-smig.mjs` — remplacer `HORAIRE_2025` / `MENSUEL_2025` par
   les valeurs du millésime précédent (constantes légales sourcées) et
   `SMAG_JOUR` depuis le texte publié. Le script refuse de builder si
   `SMIG_ANNEE !== ANNEE` ou si un montant dérive des oracles.
3. `scripts/site.mjs` — `PAGE_SMIG.titre`, `description`, `ogDescription`,
   `nomApp`, les montants de `FAQ_SMIG` et `FOOT_SMIG.dateVerification`.
4. `scripts/og.mjs` — millésime et montants de l'image OG SMIG.
5. `tests/site.test.ts` + `tests/e2e-smig.mjs` — mettre à jour les oracles
   (mêmes valeurs que le script, au centime).
6. `npm run chiffres-smig && npm run seo && npm run og && npm run build`,
   `npx vitest run`, puis `npm run preview -- --port 4173` +
   `npm run test:e2e`.

## Conventions

- Règles de calcul : **données d'abord** (`src/baremes.ts`) + golden tests —
  tout amendement fiscal passe par là, jamais dans les adaptateurs UI.
- Montants : moteur pur + tests vitest avant UI. Pas de backend.
- Arrondi : `round2` par ligne (paie réelle) — le comparateur suit le moteur.
- CSS : `@layer base, composants, responsive, print, motion`.
