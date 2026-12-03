// Build 5/7 — chiffres de /smig-maroc sortis du moteur, JAMAIS de la main.
// Câblé AVANT `npm run seo` dans `npm run build` :
//   1) calcMensuel / format / baremes chargés via l'API Vite (SSR) — la page
//      statique et l'app partagent EXACTEMENT le même moteur et les mêmes
//      formatters (D2) ;
//   2) oracles du build 5/7 (02/12/2026) re-vérifiés à ≤ 0,02 MAD : toute
//      divergence STOPPE le build avant toute écriture ;
//   3) régions CHIFFRES:* de smig-maroc.html stampées (H1, tampon, montants,
//      historique 2025 → 2026, bulletin au SMIG, SMIG/SMAG, comparaison IR
//      2026 → 2027, bandeau simulateur).
// Les montants 2025 (17,10 / 3 266,10) et le SMAG (97,44) sont des constantes
// légales sourcées (docs/Calcul.md §10 ; note de présentation PLF 2027), pas
// des sorties du moteur : le moteur ne calcule que le millésime courant.
//
// URL evergreen (ADR 0001) : au 1er janvier, mettre à jour SMIG_MENSUEL dans
// src/baremes.ts puis les constantes 2025 → 2026 ci-dessous ; le reste de la
// page suit le moteur sans retouche manuelle.
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { insideRoot, region } from './regions.mjs';
import { ANNEE, ANNEE_CIBLE, PAGE_SMIG } from './site.mjs';

const FICHIER = 'smig-maroc.html';
const TOL = 0.02; // MAD — tolérance build 5/7
const IND = '                '; // indentation des lignes de tableau

// Constantes légales sourcées (hors moteur) : millésime précédent + SMAG.
const HORAIRE_2025 = 17.1;
const MENSUEL_2025 = 3266.1;
const SMAG_JOUR = 97.44;

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

try {
  const { calcMensuel, round2 } = await vite.ssrLoadModule('/src/calcul.ts');
  const { montant, court, entier } = await vite.ssrLoadModule('/src/format.ts');
  const { BAREMES, SMIG_MENSUEL, SMIG_ANNEE, CNSS, AMO } = await vite.ssrLoadModule('/src/baremes.ts');

  if (SMIG_ANNEE !== ANNEE) {
    throw new Error(
      `SMIG_ANNEE (${SMIG_ANNEE}) ≠ ANNEE (${ANNEE}) : la page /smig-maroc affiche l'année ${ANNEE} — STOP.`,
    );
  }

  /** Profil courant (même que les pages F6 et barèmes) : panier 500 + transport
   * 500, AMO, sans CIMR ni personne à charge, sans ancienneté. */
  const PROFIL = {
    dateEmbauche: '',
    panier: 500,
    transport: 500,
    amoOui: true,
    tauxCimr: 0,
    nbCharges: 0,
  };
  const resultat = (brutBase, annee) => calcMensuel({ ...PROFIL, brutBase, annee });
  const sansIndemnites = (annee) => calcMensuel({ ...PROFIL, panier: 0, transport: 0, brutBase: SMIG_MENSUEL, annee });

  /** Assertion d'oracle : divergence > TOL = build mort, rien n'est stampé. */
  const proche = (calcule, oracle, label) => {
    if (Math.abs(calcule - oracle) > TOL) {
      throw new Error(
        `Oracle divergent ${label} : moteur ${calcule} vs oracle ${oracle} (tolérance ${TOL} MAD) — STOP, griller avant d'écrire la page.`,
      );
    }
  };

  const horaire = round2(SMIG_MENSUEL / 191);
  const annuel = round2(SMIG_MENSUEL * 12);

  // ---------------------------------------------------------------------------
  // 1) Oracles du build 5/7 (02/12/2026).
  // ---------------------------------------------------------------------------
  proche(horaire, 17.92, 'SMIG horaire (17,92 × 191 = 3 422,72)');
  proche(round2(horaire * 191), SMIG_MENSUEL, 'SMIG mensuel reconstitué');
  proche(annuel, 41072.64, 'équivalent annuel du SMIG (× 12)');

  const r26 = resultat(SMIG_MENSUEL, 2026);
  proche(r26.sbi, 3422.72, 'SBI au SMIG (2026)');
  proche(r26.fp, 1197.95, 'FP au SMIG (2026)');
  proche(r26.cnss, 153.34, 'CNSS au SMIG (2026)');
  proche(r26.amo, 77.35, 'AMO au SMIG (2026)');
  proche(r26.sni, 1994.08, 'SNI au SMIG (2026)');
  proche(r26.irNet, 0, 'IR net au SMIG (2026)');
  proche(r26.net, 4192.03, 'net au SMIG (2026)');
  proche(r26.totalGains, 4422.72, 'total gains au SMIG (2026)');
  if (r26.trancheIndex !== 0 || Math.abs(r26.tauxIR) > 1e-9) {
    throw new Error(`Tranche 2026 attendue T1 · 0 %, obtenu ${r26.trancheLabel} — STOP.`);
  }

  const r27 = resultat(SMIG_MENSUEL, 2027);
  proche(r27.fp, 1540.22, 'FP au SMIG (2027)');
  proche(r27.sni, 1651.81, 'SNI au SMIG (2027)');
  proche(r27.irNet, 0, 'IR net au SMIG (2027)');
  proche(r27.net, 4192.03, 'net au SMIG (2027)');

  const r26sec = sansIndemnites(2026);
  proche(r26sec.net, 3192.03, 'net au SMIG sans panier/transport (2026)');
  proche(r26sec.sni, 1994.08, 'SNI au SMIG sans panier/transport (2026)');

  const r27sec = sansIndemnites(2027);
  proche(r27sec.net, 3192.03, 'net au SMIG sans panier/transport (2027)');
  proche(r27sec.sni, 1651.81, 'SNI au SMIG sans panier/transport (2027)');

  const hausse = round2(SMIG_MENSUEL - MENSUEL_2025);
  const hausseHoraire = round2(horaire - HORAIRE_2025);
  const haussePct = round2((hausse / MENSUEL_2025) * 100);
  proche(hausse, 156.62, 'hausse mensuelle 2025 → 2026');
  proche(hausseHoraire, 0.82, 'hausse horaire 2025 → 2026');
  proche(haussePct, 4.8, 'hausse en % 2025 → 2026');

  if (BAREMES[2026].statut !== 'en-vigueur') {
    throw new Error(`Barème 2026 statut « ${BAREMES[2026].statut} » — STOP.`);
  }

  // ---------------------------------------------------------------------------
  // 2) Fanion « tout le texte chiffré vient du moteur » : la FAQ de PAGE_SMIG
  //    porte le net, le SNI, les cotisations, la hausse et le SMAG. L'assertion
  //    meurt si on édite la FAQ sans re-dériver (site.mjs reste aligné).
  // ---------------------------------------------------------------------------
  const norm = (s) => s.replace(/[\s─]/g, '');
  const faq = PAGE_SMIG.faq.map(({ a }) => a).join(' ');
  for (const [valeur, label] of [
    [court(horaire), 'SMIG horaire'],
    [montant(SMIG_MENSUEL), 'SMIG mensuel'],
    [montant(hausse), 'hausse mensuelle'],
    [court(haussePct), 'hausse en %'],
    [montant(r26.net), 'net au SMIG (2026)'],
    [montant(r26.cnss), 'CNSS au SMIG (2026)'],
    [montant(r26.amo), 'AMO au SMIG (2026)'],
    [montant(r26.sni), 'SNI au SMIG (2026)'],
    [montant(r26sec.net), 'net sans indemnités (2026)'],
    [montant(SMAG_JOUR), 'SMAG journalier'],
    [montant(r27.sni), 'SNI au SMIG (2027)'],
    [montant(r27.net), 'net au SMIG (2027)'],
    [entier(ANNEE_CIBLE), 'millésime PLF (FAQ)'],
  ]) {
    if (!norm(faq).includes(norm(valeur))) {
      throw new Error(
        `FAQ de PAGE_SMIG sans « ${valeur} » (${label}) — aligner scripts/site.mjs sur le moteur.`,
      );
    }
  }

  // ---------------------------------------------------------------------------
  // 3) Stamping des régions CHIFFRES:* — montants au centime via format.ts,
  //    lexique CONTEXT.md (brut de base, SBI, SNI, FP = déduction fiscale).
  // ---------------------------------------------------------------------------
  region(FICHIER, 'H1', `SMIG Maroc ${ANNEE} : ${montant(SMIG_MENSUEL)} MAD par mois`, 'CHIFFRES');
  region(
    FICHIER,
    'STAMP',
    `<span>SMIG ${ANNEE}</span><strong>${montant(SMIG_MENSUEL)} MAD</strong>`,
    'CHIFFRES',
  );
  region(
    FICHIER,
    'H2-MONTANT',
    `SMIG ${ANNEE} : ${court(horaire)} MAD par heure, ${montant(SMIG_MENSUEL)} MAD par mois`,
    'CHIFFRES',
  );
  region(
    FICHIER,
    'SMIG',
    [
      `${IND}<tr><td>Horaire</td><td class="num mono">${montant(horaire)} MAD</td><td class="num mono">191 h/mois</td></tr>`,
      `${IND}<tr class="strong"><td>Mensuel</td><td class="num mono">${montant(SMIG_MENSUEL)} MAD</td><td class="num mono">${court(horaire)} × 191 h</td></tr>`,
      `${IND}<tr><td>Équivalent annuel</td><td class="num mono">${montant(annuel)} MAD</td><td class="num mono">× 12 mois</td></tr>`,
    ].join('\n'),
    'CHIFFRES',
  );

  region(
    FICHIER,
    'H2-HISTORIQUE',
    `SMIG 2025 → 2026 : +${montant(hausse)} MAD/mois`,
    'CHIFFRES',
  );
  region(
    FICHIER,
    'HISTORIQUE',
    [
      `${IND}<tr><td>2025</td><td class="num mono">${montant(HORAIRE_2025)}</td><td class="num mono">${montant(MENSUEL_2025)}</td><td class="num mono">référence</td></tr>`,
      `${IND}<tr class="strong"><td>2026</td><td class="num mono">${montant(horaire)}</td><td class="num mono">${montant(SMIG_MENSUEL)}</td><td class="num mono">+${montant(hausse)} (+${montant(haussePct)} %)</td></tr>`,
    ].join('\n'),
    'CHIFFRES',
  );

  const minus = (n) => (n === 0 ? montant(0) : `−${montant(Math.abs(n))}`);
  region(
    FICHIER,
    'BULLETIN',
    [
      `${IND}<tr><td>Brut de base (SBI)</td><td class="num mono">${montant(r26.sbi)}</td></tr>`,
      `${IND}<tr><td>Panier + transport</td><td class="num mono">+${montant(r26.totalGains - r26.sbi)}</td></tr>`,
      `${IND}<tr class="strong"><td>Total gains</td><td class="num mono">${montant(r26.totalGains)}</td></tr>`,
      `${IND}<tr><td>Frais professionnels (${court(r26.tauxFP * 100)} %, déduction fiscale)</td><td class="num mono">${montant(r26.fp)}</td></tr>`,
      `${IND}<tr><td>CNSS (${court(CNSS.taux * 100)} %, plafonnée)</td><td class="num mono">${minus(r26.cnss)}</td></tr>`,
      `${IND}<tr><td>AMO (${court(AMO.taux * 100)} %)</td><td class="num mono">${minus(r26.amo)}</td></tr>`,
      `${IND}<tr class="strong"><td>SNI (assiette de l'IR)</td><td class="num mono">${montant(r26.sni)}</td></tr>`,
      `${IND}<tr><td>IR net (${r26.trancheLabel})</td><td class="num mono">${minus(r26.irNet)}</td></tr>`,
      `${IND}<tr class="net-row"><td>Net à payer</td><td class="num mono">${montant(r26.net)}</td></tr>`,
    ].join('\n'),
    'CHIFFRES',
  );

  region(
    FICHIER,
    'SMAG',
    [
      `${IND}<tr><td>SMIG</td><td>Privé non agricole</td><td class="num mono">${montant(horaire)} MAD/h (191 h)<br />${montant(SMIG_MENSUEL)} MAD/mois</td></tr>`,
      `${IND}<tr><td>SMAG</td><td>Agricole</td><td class="num mono">${montant(SMAG_JOUR)} MAD/jour</td></tr>`,
    ].join('\n'),
    'CHIFFRES',
  );

  const ligneCompare = (label, a, b) =>
    `${IND}<tr><td>${label}</td><td class="num mono">${a}</td><td class="num mono">${b}</td></tr>`;
  region(
    FICHIER,
    'IR2027',
    [
      ligneCompare('Frais professionnels (déduction)', `${court(r26.tauxFP * 100)} % → ${montant(r26.fp)}`, `${court(r27.tauxFP * 100)} % → ${montant(r27.fp)}`),
      ligneCompare('SNI (assiette de l’IR)', montant(r26.sni), montant(r27.sni)),
      ligneCompare('IR net', montant(r26.irNet), montant(r27.irNet)),
      ligneCompare('Net à payer', montant(r26.net), montant(r27.net)),
    ].join('\n'),
    'CHIFFRES',
  );

  region(
    FICHIER,
    'BANDEAU',
    [
      '        <a class="bandeau" href="/">',
      '          <span class="badge-nouveau">Simulateur</span>',
      `          <span class="bandeau-texte"><b>Votre net au SMIG ou au-delà</b><small>Brut de base, panier, transport, CNSS, AMO, CIMR, IR : votre bulletin au centime.</small></span>`,
      '          <span class="bandeau-cta">Calculer<span class="bandeau-fleche" aria-hidden="true">→</span></span>',
      '        </a>',
    ].join('\n'),
    'CHIFFRES',
  );

  // ---------------------------------------------------------------------------
  // 4) Fanion anti-drift de la prose (hors FAQ, stampée après par seo.mjs) :
  //    chaque montant affiché dans les paragraphes doit coïncider avec le
  //    moteur. Une retouche manuelle d'un chiffre casse le build.
  // ---------------------------------------------------------------------------
  const html = readFileSync(insideRoot(FICHIER), 'utf8')
    .replace(/<!-- SEO:[A-Z0-9-]+:START -->[\s\S]*?<!-- SEO:[A-Z0-9-]+:END -->/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
  const prose = norm(html);
  for (const [valeur, label] of [
    [court(horaire), 'SMIG horaire'],
    [montant(SMIG_MENSUEL), 'SMIG mensuel'],
    [montant(hausseHoraire), 'hausse horaire'],
    [montant(hausse), 'hausse mensuelle'],
    [court(haussePct), 'hausse en %'],
    [montant(r26.totalGains), 'total gains au SMIG'],
    [montant(r26.cnss), 'CNSS au SMIG'],
    [montant(r26.amo), 'AMO au SMIG'],
    [montant(r26.fp), 'FP au SMIG'],
    [montant(r26.sni), 'SNI au SMIG'],
    [montant(r26.net), 'net au SMIG'],
    [montant(r26sec.net), 'net sans indemnités'],
    [montant(SMAG_JOUR), 'SMAG journalier'],
    [montant(r27.sni), 'SNI au SMIG 2027'],
    [montant(r27.net), 'net au SMIG 2027'],
    [montant(BAREMES[2027].irMensuel[0].au), 'exonération mensuelle 2027'],
    [court(BAREMES[2027].fp[0].taux * 100), 'taux FP 2027'],
    [montant(BAREMES[2026].irMensuel[0].au), 'première tranche 2026'],
  ]) {
    if (!prose.includes(norm(valeur))) {
      throw new Error(
        `Texte de ${FICHIER} sans « ${valeur} » (${label}) — aligner la page sur le moteur.`,
      );
    }
  }

  console.log(
    `CHIFFRES OK (SMIG) : oracles ≤ ${TOL} MAD (SMIG ${montant(SMIG_MENSUEL)} → net ${montant(r26.net)}, SNI ${montant(r26.sni)}, IR 0 ; sans indemnités ${montant(r26sec.net)} ; hausse +${montant(hausse)}/mois) · 10 régions stampées dans ${FICHIER}`,
  );
} finally {
  await vite.close();
}
