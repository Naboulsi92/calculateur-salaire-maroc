// Build 6/7 — chiffres de /heures-supplementaires sortis du moteur, JAMAIS de
// la main. Câblé AVANT `npm run seo` dans `npm run build` :
//   1) heuresSupp.ts / calcul.ts / format.ts / baremes.ts chargés via l'API Vite
//      (SSR) : la page statique et l'app partagent EXACTEMENT le même moteur ;
//   2) oracles du build 6/7 (03/12/2026) re-vérifiés à ≤ 0,02 MAD : toute
//      divergence STOPPE le build avant toute écriture ;
//   3) régions CHIFFRES:* stampées (H1, tampon, taux majorés, exemple 10 h,
//      bulletin à +25 %, comparaison IR 2026 → 2027, bandeau simulateur).
//
// Références légales (constantes du texte, pas des sorties du moteur) :
// Code du travail art. 184 (44 h/semaine, 2 288 h/an), art. 198 (paiement avec
// le salaire du mois), art. 201 (25 / 50 / 50 / 100 %) et art. 202 (assiette) ;
// décret n° 2-04-570 (contingent 80 h, porté à 100 h — BO n° 5280).
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { insideRoot, region } from './regions.mjs';
import { ANNEE, ANNEE_CIBLE, PAGE_HEURES_SUPP } from './site.mjs';

const FICHIER = PAGE_HEURES_SUPP.fichier;
const TOL = 0.02; // MAD — tolérance build 6/7
const IND = '              '; // indentation des lignes de tableau

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

try {
  const { calcHeuresSupp, tauxHoraire, CATEGORIES_HS, HEURES_MENSUELLES } =
    await vite.ssrLoadModule('/src/heuresSupp.ts');
  const { calcMensuel, round2 } = await vite.ssrLoadModule('/src/calcul.ts');
  const { montant, court } = await vite.ssrLoadModule('/src/format.ts');
  const { BAREMES, SMIG_MENSUEL, CNSS, AMO } = await vite.ssrLoadModule('/src/baremes.ts');

  if (HEURES_MENSUELLES !== 191) {
    throw new Error(`HEURES_MENSUELLES (${HEURES_MENSUELLES}) ≠ 191 : toute la page est bâtie sur 191 h — STOP.`);
  }

  const attendu = [
    ['jour25', 0.25],
    ['nuit50', 0.5],
    ['reposJour50', 0.5],
    ['reposNuit100', 1],
  ];
  const obtenu = CATEGORIES_HS.map((c) => [c.id, c.majoration]);
  if (JSON.stringify(obtenu) !== JSON.stringify(attendu)) {
    throw new Error(`Majorations art. 201 inattendues : ${JSON.stringify(obtenu)} — STOP.`);
  }

  /** Assertion d'oracle : divergence > TOL = build mort, rien n'est stampé. */
  const proche = (calcule, oracle, label) => {
    if (Math.abs(calcule - oracle) > TOL) {
      throw new Error(
        `Oracle divergent ${label} : moteur ${calcule} vs oracle ${oracle} (tolérance ${TOL} MAD) — STOP, griller avant d'écrire la page.`,
      );
    }
  };

  // ---------------------------------------------------------------------------
  // 1) Oracles du build 6/7 (03/12/2026) — profil panier + transport = 1 000,
  //    AMO, sans CIMR ni personne à charge, sans ancienneté.
  // ---------------------------------------------------------------------------
  const cas = (brutBase, heures, annee) =>
    calcHeuresSupp({ brutBase, heures, indemnites: 1000, annee });
  const r25 = cas(10000, { jour25: 10 }, 2026);
  const r50 = cas(10000, { nuit50: 10 }, 2026);
  const r100 = cas(10000, { reposNuit100: 10 }, 2026);
  const r27 = cas(10000, { jour25: 10 }, 2027);
  const rSmig = cas(SMIG_MENSUEL, { jour25: 10 }, 2026);
  const sans27 = calcMensuel({
    brutBase: 10000,
    dateEmbauche: '',
    panier: 1000,
    transport: 0,
    amoOui: true,
    tauxCimr: 0,
    nbCharges: 0,
    annee: 2027,
  });

  proche(tauxHoraire(10000), 52.36, 'taux horaire à 10 000 MAD');
  proche(r25.lignes[0].tauxMajore, 65.45, 'taux +25 % à 10 000 MAD');
  proche(r25.lignes[1].tauxMajore, 78.54, 'taux +50 % à 10 000 MAD');
  proche(r25.lignes[3].tauxMajore, 104.72, 'taux +100 % à 10 000 MAD');

  for (const [nom, r, totalHS, net, gain, ir, amo, sni] of [
    ['+25 %', r25, 654.5, 10400.53, 496.89, 744.38, 240.79, 7481.28],
    ['+50 %', r50, 785.4, 10499.9, 596.26, 772.95, 243.75, 7576.5],
    ['+100 %', r100, 1047.2, 10698.65, 795.01, 830.08, 249.67, 7766.93],
  ]) {
    proche(r.totalHS, totalHS, `total HS ${nom}`);
    proche(r.brutTotal, 10000 + totalHS, `brut total ${nom}`);
    proche(r.avecHS.net, net, `net avec HS ${nom}`);
    proche(r.gainNet, gain, `gain net ${nom}`);
    proche(r.avecHS.irNet, ir, `IR net ${nom}`);
    proche(r.avecHS.amo, amo, `AMO ${nom}`);
    proche(r.avecHS.sni, sni, `SNI ${nom}`);
  }

  proche(r25.sansHS.net, 9903.64, 'net sans HS (2026)');
  proche(r25.sansHS.fp, 2500, 'FP sans HS (2026)');
  proche(r25.sansHS.amo, 226, 'AMO sans HS (2026)');
  proche(r25.sansHS.sni, 7005.2, 'SNI sans HS (2026)');
  proche(r25.sansHS.irNet, 601.56, 'IR net sans HS (2026)');
  proche(r25.avecHS.fp, 2663.63, 'FP avec HS +25 %');
  proche(r25.avecHS.cnss, 268.8, 'CNSS avec HS +25 % (plafonnée)');
  proche(r25.sansHS.cnss, 268.8, 'CNSS sans HS (plafonnée)');
  proche(round2(r25.avecHS.amo - r25.sansHS.amo), 14.79, 'delta AMO des HS');
  proche(round2(r25.avecHS.irNet - r25.sansHS.irNet), 142.82, 'delta IR des HS');
  if (r25.avecHS.trancheLabel !== 'T4 · 30%') {
    throw new Error(`Tranche 2026 attendue T4 · 30 %, obtenu ${r25.avecHS.trancheLabel} — STOP.`);
  }

  proche(r27.avecHS.net, 10865.93, 'net avec HS (2027)');
  proche(r27.sansHS.net, 10346.35, 'net sans HS (2027)');
  proche(r27.gainNet, 519.58, 'gain net HS (2027)');
  proche(r27.avecHS.irNet, 278.98, 'IR net avec HS (2027)');
  proche(r27.avecHS.fp, 2916.67, 'FP avec HS (2027, plafond)');
  proche(sans27.net, 10346.35, 'net sans HS (2027, contrôle croisé)');
  proche(sans27.irNet, 158.85, 'IR sans HS (2027)');
  proche(sans27.sni, 6588.53, 'SNI sans HS (2027)');
  proche(r27.sansHS.sni, 6588.53, 'SNI sans HS (2027, via heuresSupp)');
  if (r27.avecHS.trancheLabel !== 'T3 · 20%') {
    throw new Error(`Tranche 2027 attendue T3 · 20 %, obtenu ${r27.avecHS.trancheLabel} — STOP.`);
  }

  proche(rSmig.tauxHoraire, 17.92, 'taux horaire au SMIG');
  proche(rSmig.lignes[0].tauxMajore, 22.4, 'SMIG +25 %');
  proche(rSmig.lignes[1].tauxMajore, 26.88, 'SMIG +50 %');
  proche(rSmig.lignes[3].tauxMajore, 35.84, 'SMIG +100 %');
  proche(rSmig.totalHS, 224, 'total HS au SMIG');
  proche(rSmig.avecHS.net, 4400.93, 'net avec HS au SMIG');
  proche(rSmig.gainNet, 208.9, 'gain net HS au SMIG');
  proche(rSmig.sansHS.net, 4192.03, 'net sans HS au SMIG');
  proche(rSmig.avecHS.cnss, 163.37, 'CNSS avec HS au SMIG');
  proche(rSmig.sansHS.cnss, 153.34, 'CNSS sans HS au SMIG');
  proche(rSmig.avecHS.amo, 82.42, 'AMO avec HS au SMIG');
  proche(rSmig.sansHS.amo, 77.35, 'AMO sans HS au SMIG');

  if (BAREMES[2026].statut !== 'en-vigueur') {
    throw new Error(`Barème 2026 statut « ${BAREMES[2026].statut} » — STOP.`);
  }
  if (BAREMES[ANNEE_CIBLE].statut !== 'projet') {
    throw new Error(`Barème ${ANNEE_CIBLE} statut « ${BAREMES[ANNEE_CIBLE].statut} » — STOP (PLF).`);
  }

  // ---------------------------------------------------------------------------
  // 2) Fanion « tout le texte chiffré vient du moteur » : la FAQ de
  //    PAGE_HEURES_SUPP porte les taux, le net, les cotisations et le gain.
  // ---------------------------------------------------------------------------
  const norm = (s) => s.replace(/[\s─]/g, '');
  const faq = PAGE_HEURES_SUPP.faq.map(({ a }) => a).join(' ');
  for (const [valeur, label] of [
    [montant(tauxHoraire(10000)), 'taux horaire à 10 000 MAD'],
    [montant(r25.totalHS), 'total HS +25 %'],
    [montant(r25.sansHS.net), 'net sans HS'],
    [montant(r25.avecHS.net), 'net avec HS'],
    [montant(r25.gainNet), 'gain net +25 %'],
    [montant(r25.avecHS.amo - r25.sansHS.amo), 'delta AMO'],
    [montant(r25.avecHS.irNet - r25.sansHS.irNet), 'delta IR'],
    [montant(r25.avecHS.cnss), 'CNSS plafonnée'],
    [montant(r50.gainNet), 'gain net +50 %'],
    [montant(r100.gainNet), 'gain net +100 %'],
    [montant(rSmig.tauxHoraire), 'SMIG horaire'],
    [montant(rSmig.lignes[0].tauxMajore), 'SMIG +25 %'],
    [montant(rSmig.lignes[1].tauxMajore), 'SMIG +50 %'],
    [montant(rSmig.lignes[3].tauxMajore), 'SMIG +100 %'],
    [montant(r27.avecHS.net), 'net avec HS (2027)'],
    [montant(r27.gainNet), 'gain net HS (2027)'],
  ]) {
    if (!norm(faq).includes(norm(valeur))) {
      throw new Error(
        `FAQ de PAGE_HEURES_SUPP sans « ${valeur} » (${label}) — aligner scripts/site.mjs sur le moteur.`,
      );
    }
  }

  // ---------------------------------------------------------------------------
  // 3) Stamping des régions CHIFFRES:* — montants au centime via format.ts,
  //    lexique CONTEXT.md (brut de base, SBI, SNI, FP = déduction fiscale).
  // ---------------------------------------------------------------------------
  const taux25 = r25.lignes[0].tauxMajore;
  const taux100 = r25.lignes[3].tauxMajore;

  region(
    FICHIER,
    'H1',
    `Heures supplémentaires au Maroc ${ANNEE} : +25 % à +100 %`,
    'CHIFFRES',
  );
  region(
    FICHIER,
    'STAMP',
    `<span>HS ${ANNEE}</span><strong>+25 % à +100 %</strong>`,
    'CHIFFRES',
  );
  region(
    FICHIER,
    'H2-TAUX',
    `Heures supplémentaires : de ${montant(taux25)} à ${montant(taux100)} MAD l'heure`,
    'CHIFFRES',
  );
  region(
    FICHIER,
    'TAUX',
    r25.lignes
      .map(
        (l) =>
          `${IND}<tr><td>${l.label}</td><td class="num mono">+${court(l.majoration * 100)} %</td><td class="num mono">${montant(l.tauxMajore)} MAD</td></tr>`,
      )
      .join('\n'),
    'CHIFFRES',
  );
  region(
    FICHIER,
    'H2-EXEMPLE',
    `Dix heures supplémentaires : de +${montant(r25.gainNet)} à +${montant(r100.gainNet)} MAD de net`,
    'CHIFFRES',
  );

  const ligneExemple = (nom, r) =>
    `${IND}<tr><td>${nom}</td><td class="num mono">${montant(r.avecHS.net)}</td><td class="num mono">+${montant(r.gainNet)}</td></tr>`;
  region(
    FICHIER,
    'EXEMPLE',
    [
      ligneExemple('+25 %', r25),
      ligneExemple('+50 %', r50),
      ligneExemple('+100 %', r100),
    ].join('\n'),
    'CHIFFRES',
  );

  const minus = (n) => (n === 0 ? montant(0) : `−${montant(Math.abs(n))}`);
  region(
    FICHIER,
    'BULLETIN',
    [
      `${IND}<tr><td>Heures supplémentaires (10 h × ${montant(taux25)})</td><td class="num mono">+${montant(r25.totalHS)}</td></tr>`,
      `${IND}<tr class="strong"><td>Brut total (SBI)</td><td class="num mono">${montant(r25.avecHS.sbi)}</td></tr>`,
      `${IND}<tr><td>Panier + transport</td><td class="num mono">+${montant(round2(r25.gains - r25.avecHS.sbi))}</td></tr>`,
      `${IND}<tr><td>Total gains</td><td class="num mono">${montant(r25.avecHS.totalGains)}</td></tr>`,
      `${IND}<tr><td>CNSS (${court(CNSS.taux * 100)} %, plafonnée)</td><td class="num mono">${minus(r25.avecHS.cnss)}</td></tr>`,
      `${IND}<tr><td>AMO (${court(AMO.taux * 100)} %)</td><td class="num mono">${minus(r25.avecHS.amo)}</td></tr>`,
      `${IND}<tr><td>Frais professionnels (${court(r25.avecHS.tauxFP * 100)} %, déduction fiscale)</td><td class="num mono">${montant(r25.avecHS.fp)}</td></tr>`,
      `${IND}<tr class="strong"><td>SNI (assiette de l'IR)</td><td class="num mono">${montant(r25.avecHS.sni)}</td></tr>`,
      `${IND}<tr><td>IR net (${r25.avecHS.trancheLabel})</td><td class="num mono">${minus(r25.avecHS.irNet)}</td></tr>`,
      `${IND}<tr class="net-row"><td>Net à payer</td><td class="num mono">${montant(r25.avecHS.net)}</td></tr>`,
    ].join('\n'),
    'CHIFFRES',
  );

  const ligneCompare = (label, a, b) =>
    `${IND}<tr><td>${label}</td><td class="num mono">${a}</td><td class="num mono">${b}</td></tr>`;
  region(
    FICHIER,
    'IR2027',
    [
      ligneCompare('Net sans HS', montant(r25.sansHS.net), montant(r27.sansHS.net)),
      ligneCompare('Net avec 10 HS à +25 %', montant(r25.avecHS.net), montant(r27.avecHS.net)),
      ligneCompare('Gain net des HS', `+${montant(r25.gainNet)}`, `+${montant(r27.gainNet)}`),
      ligneCompare('IR net avec HS', montant(r25.avecHS.irNet), montant(r27.avecHS.irNet)),
    ].join('\n'),
    'CHIFFRES',
  );

  region(
    FICHIER,
    'BANDEAU',
    [
      '        <a class="bandeau" href="/">',
      '          <span class="badge-nouveau">Simulateur</span>',
      '          <span class="bandeau-texte"><b>Votre bulletin complet, hors heures supplémentaires</b><small>Brut de base, panier, transport, CNSS, AMO, CIMR, IR : le net au centime.</small></span>',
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
    [montant(r25.tauxHoraire), 'taux horaire à 10 000 MAD'],
    [montant(r25.lignes[0].tauxMajore), 'taux +25 %'],
    [montant(r25.lignes[1].tauxMajore), 'taux +50 %'],
    [montant(r25.lignes[3].tauxMajore), 'taux +100 %'],
    [montant(r25.totalHS), 'total HS +25 %'],
    [montant(r25.sansHS.net), 'net sans HS'],
    [montant(r25.avecHS.net), 'net avec HS'],
    [montant(r25.gainNet), 'gain net +25 %'],
    [montant(r25.avecHS.amo - r25.sansHS.amo), 'delta AMO'],
    [montant(r25.avecHS.irNet - r25.sansHS.irNet), 'delta IR'],
    [montant(r25.avecHS.cnss), 'CNSS plafonnée'],
    [montant(r50.totalHS), 'total HS +50 %'],
    [montant(r50.gainNet), 'gain net +50 %'],
    [montant(r100.totalHS), 'total HS +100 %'],
    [montant(r100.gainNet), 'gain net +100 %'],
    [montant(r25.avecHS.fp), 'FP avec HS'],
    [montant(r25.avecHS.sni), 'SNI avec HS'],
    [montant(r25.avecHS.irNet), 'IR avec HS'],
    [montant(r27.avecHS.net), 'net avec HS (2027)'],
    [montant(r27.gainNet), 'gain net HS (2027)'],
    [montant(rSmig.lignes[0].tauxMajore), 'SMIG +25 %'],
    [montant(rSmig.totalHS), 'total HS au SMIG'],
    [montant(rSmig.gainNet), 'gain net HS au SMIG'],
    [montant(rSmig.sansHS.cnss), 'CNSS sans HS au SMIG'],
    [montant(rSmig.avecHS.cnss), 'CNSS avec HS au SMIG'],
    [montant(rSmig.sansHS.amo), 'AMO sans HS au SMIG'],
    [montant(rSmig.avecHS.amo), 'AMO avec HS au SMIG'],
  ]) {
    if (!prose.includes(norm(valeur))) {
      throw new Error(
        `Texte de ${FICHIER} sans « ${valeur} » (${label}) — aligner la page sur le moteur.`,
      );
    }
  }

  console.log(
    `CHIFFRES OK (HS) : oracles ≤ ${TOL} MAD (10 000 → ${montant(r25.avecHS.net)} net avec 10 HS +25 %, gain ${montant(r25.gainNet)} ; +50 % gain ${montant(r50.gainNet)} ; +100 % gain ${montant(r100.gainNet)} ; 2027 gain ${montant(r27.gainNet)}) · 9 régions stampées dans ${FICHIER}`,
  );
} finally {
  await vite.close();
}
