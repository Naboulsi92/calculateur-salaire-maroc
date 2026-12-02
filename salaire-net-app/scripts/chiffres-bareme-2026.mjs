// Build 3/7 (ticket 12) — chiffres de /bareme-ir-2026 sortis du moteur,
// JAMAIS de la main. Câblé AVANT `npm run seo` dans `npm run build` :
//   1) calcMensuel / impotTranche / format / baremes chargés via l'API Vite
//      (SSR) — la page statique et l'app partagent EXACTEMENT le même moteur
//      et les mêmes formatters (D2) ;
//   2) oracles du ticket 12 (02/12/2026) re-vérifiés à ≤ 0,02 MAD : toute
//      divergence STOPPE le build avant toute écriture (changement LF
//      suspecté → griller, ne pas « coller à la main ») ;
//   3) régions CHIFFRES:* de bareme-ir-2026.html stampées (barème mensuel,
//      barème annuel, frais professionnels, exemple 10 000, exemples
//      brut→net, bandeau 2027).
// Le barème est la donnée du registre (BAREMES[2026]) : le script ne recopie
// aucun taux, il lit `irMensuel`, `irAnnuel` et `fp`.
import { createServer } from 'vite';
import { region } from './regions.mjs';
import { PAGE_BAREME_2026 } from './site.mjs';

const FICHIER = 'bareme-ir-2026.html';
const TOL = 0.02; // MAD — tolérance ticket 12
const IND = '                '; // indentation des lignes de tableau

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

try {
  const { calcMensuel, impotTranche, round2 } = await vite.ssrLoadModule('/src/calcul.ts');
  const { montant, court, entier } = await vite.ssrLoadModule('/src/format.ts');
  const { BAREMES, CNSS, AMO } = await vite.ssrLoadModule('/src/baremes.ts');

  /** Profil courant (même que les pages F6) : panier 500 + transport 500, AMO,
   * sans CIMR ni personne à charge, sans ancienneté. */
  const PROFIL = {
    dateEmbauche: '',
    panier: 500,
    transport: 500,
    amoOui: true,
    tauxCimr: 0,
    nbCharges: 0,
  };
  const resultat = (brutBase, annee) => calcMensuel({ ...PROFIL, brutBase, annee });

  /** Assertion d'oracle : divergence > TOL = build mort, rien n'est stampé. */
  const proche = (calcule, oracle, label) => {
    if (Math.abs(calcule - oracle) > TOL) {
      throw new Error(
        `Oracle divergent ${label} : moteur ${calcule} vs oracle ${oracle} (tolérance ${TOL} MAD) — STOP, griller avant d'écrire la page.`,
      );
    }
  };

  // ---------------------------------------------------------------------------
  // 1) Oracles (ticket 12, 02/12/2026) — barème LF 50-25 + chaîne 10 000.
  // ---------------------------------------------------------------------------
  const b = BAREMES[2026];
  if (!b || b.statut !== 'en-vigueur') {
    throw new Error(`Barème 2026 absent ou non en vigueur (statut ${b?.statut}) — STOP.`);
  }
  if (b.irMensuel.length !== 6 || b.irAnnuel.length !== 6 || b.fp.length !== 2) {
    throw new Error(
      `Structure du barème 2026 inattendue : ${b.irMensuel.length} tranches mensuelles, ${b.irAnnuel.length} annuelles, ${b.fp.length} paliers FP — STOP.`,
    );
  }

  const r10 = resultat(10000);
  proche(r10.sbi, 10000, 'SBI au brut 10 000');
  proche(r10.fp, 2500, 'frais professionnels au brut 10 000');
  proche(r10.cnss, 268.8, 'CNSS au brut 10 000');
  proche(r10.amo, 226, 'AMO au brut 10 000');
  proche(r10.sni, 7005.2, 'SNI au brut 10 000');
  proche(r10.irNet, 601.56, 'IR net au brut 10 000');
  proche(r10.net, 9903.64, 'net au brut 10 000');
  if (r10.trancheIndex !== 3 || Math.abs(r10.tauxIR - 0.3) > 1e-9) {
    throw new Error(`Tranche attendue T4 · 30 %, obtenu ${r10.trancheLabel} — STOP.`);
  }
  const impot10 = impotTranche(r10.sni, b.irMensuel);
  proche(impot10.brut, 601.56, 'IR brut (SNI 7 005,20)');
  if (impot10.tranche.label !== 'T4 · 30%') {
    throw new Error(`Tranche IR attendue « T4 · 30% », obtenu « ${impot10.tranche.label} » — STOP.`);
  }

  const r5 = resultat(5000);
  proche(r5.irNet, 0, 'IR net au brut 5 000 (T1)');
  const r6 = resultat(6000);
  proche(r6.irNet, 16.23, 'IR net au brut 6 000 (T2)');
  const r8 = resultat(8000);
  proche(r8.irNet, 276.75, 'IR net au brut 8 000 (T3)');
  const r15 = resultat(15000);
  proche(r15.fp, 2916.67, 'FP plafonnés au brut 15 000');
  proche(r15.irNet, 2068.35, 'IR net au brut 15 000 (T5)');
  const r20 = resultat(20000);
  proche(r20.irNet, 3770.81, 'IR net au brut 20 000 (T6)');
  const rSmig = resultat(3422.72);
  proche(rSmig.net, 4192.03, 'net au SMIG');

  const r27 = resultat(10000, 2027);
  proche(r27.net, 10346.35, 'net 2027 au brut 10 000');
  proche(r27.irNet, 158.85, 'IR 2027 au brut 10 000');
  const ecart27 = round2(r27.net - r10.net);
  proche(ecart27, 442.71, 'écart 2027');
  const ecartAn27 = round2(r27.annual.net - r10.annual.net);
  proche(ecartAn27, 5312.52, 'écart annuel 2027');

  // ---------------------------------------------------------------------------
  // 2) Fanion « tout le texte chiffré vient du moteur » : la FAQ de
  //    PAGE_BAREME_2026 porte le SNI, l'IR et le net du profil 10 000, ainsi
  //    que le plafond FP mensuel. L'assertion meurt si on édite la FAQ sans
  //    re-dériver (site.mjs reste aligné sur le moteur).
  // ---------------------------------------------------------------------------
  const norm = (s) => s.replace(/[\s─]/g, '');
  const faq = PAGE_BAREME_2026.faq.map(({ a }) => a).join(' ');
  for (const [valeur, label] of [
    [montant(r10.sni), 'SNI 10 000'],
    [montant(r10.irNet), 'IR 10 000'],
    [montant(r10.net), 'net 10 000'],
    [montant(r15.fp), 'plafond FP mensuel'],
    [entier(b.irAnnuel[0].au), 'exonération annuelle'],
    [montant(b.irMensuel[0].au), 'borne mensuelle T1'],
  ]) {
    if (!norm(faq).includes(norm(valeur))) {
      throw new Error(
        `FAQ de PAGE_BAREME_2026 sans « ${valeur} » (${label}) — aligner scripts/site.mjs sur le moteur.`,
      );
    }
  }

  // ---------------------------------------------------------------------------
  // 3) Stamping des régions CHIFFRES:* — labels T1–T6 du registre (lexique
  //    CONTEXT.md), montants au centime via format.ts.
  // ---------------------------------------------------------------------------
  const lignesBareme = (tranches, suffixe) =>
    tranches
      .map((t) => {
        const label = t.label.split('·')[0].trim();
        const bornes =
          t.au === Infinity ? `${montant(t.du)} et plus` : `${montant(t.du)} – ${montant(t.au)}`;
        return `${IND}<tr><td>${label}</td><td class="num mono">${bornes}</td><td class="num mono">${court(t.taux * 100)} %</td><td class="num mono">${montant(t.deduction)}</td></tr>`;
      })
      .join('\n');

  region(FICHIER, 'MENSUEL', lignesBareme(b.irMensuel), 'CHIFFRES');
  region(FICHIER, 'ANNUEL', lignesBareme(b.irAnnuel), 'CHIFFRES');

  const [fp1, fp2] = b.fp;
  region(
    FICHIER,
    'FP',
    [
      `${IND}<tr><td>Jusqu'à ${montant(fp1.seuilAnnuel)} MAD</td><td class="num mono">${court(fp1.taux * 100)} %</td><td class="num mono">${montant(fp1.plafondAnnuel)}</td><td class="num mono">${montant(fp1.plafondAnnuel / 12)}</td></tr>`,
      `${IND}<tr><td>Au-delà de ${montant(fp1.seuilAnnuel)} MAD</td><td class="num mono">${court(fp2.taux * 100)} %</td><td class="num mono">${montant(fp2.plafondAnnuel)}</td><td class="num mono">${montant(fp2.plafondAnnuel / 12)}</td></tr>`,
    ].join('\n'),
    'CHIFFRES',
  );

  const minus = (n) => (n === 0 ? montant(0) : `−${montant(Math.abs(n))}`);
  region(
    FICHIER,
    'METHODE',
    [
      `${IND}<tr><td>SBI (brut de base + ancienneté)</td><td class="num mono">${montant(r10.sbi)}</td></tr>`,
      `${IND}<tr><td>Frais professionnels (${court(r10.tauxFP * 100)} %, déduction fiscale)</td><td class="num mono">${montant(r10.fp)}</td></tr>`,
      `${IND}<tr><td>CNSS (${court(CNSS.taux * 100)} %, plafonnée)</td><td class="num mono">${minus(r10.cnss)}</td></tr>`,
      `${IND}<tr><td>AMO (${court(AMO.taux * 100)} %)</td><td class="num mono">${minus(r10.amo)}</td></tr>`,
      `${IND}<tr class="strong"><td>SNI (assiette de l'IR)</td><td class="num mono">${montant(r10.sni)}</td></tr>`,
      `${IND}<tr><td>IR brut (${court(r10.tauxIR * 100)} % × SNI − ${montant(impot10.tranche.deduction)})</td><td class="num mono">${minus(impot10.brut)}</td></tr>`,
      `${IND}<tr><td>IR net (${r10.familleDed === 0 ? '0 personne à charge' : 'déduction famille'})</td><td class="num mono">${minus(r10.irNet)}</td></tr>`,
      `${IND}<tr class="net-row"><td>Net à payer</td><td class="num mono">${montant(r10.net)}</td></tr>`,
    ].join('\n'),
    'CHIFFRES',
  );

  /** Planche brut → net : SMIG, T1, T2, T3, T4 (forte), T5, T6. */
  const PLANCHE = [
    [3422.72, ' (SMIG)'],
    [5000, ''],
    [6000, ''],
    [8000, ''],
    [10000, ''],
    [15000, ''],
    [20000, ''],
  ];
  const resPlanche = PLANCHE.map(([brut]) => resultat(brut));
  region(
    FICHIER,
    'EXEMPLES',
    PLANCHE.map(([brut, suffixe], i) => {
      const rr = resPlanche[i];
      const ouvrant = brut === 10000 ? '<tr class="strong">' : '<tr>';
      return `${IND}${ouvrant}<td>${montant(brut)}${suffixe}</td><td class="num mono">${montant(rr.sni)}</td><td class="num mono">${montant(rr.irNet)}</td><td class="num mono">${montant(rr.net)}</td></tr>`;
    }).join('\n'),
    'CHIFFRES',
  );

  region(
    FICHIER,
    'BANDEAU-2027',
    [
      '        <a class="bandeau" href="/salaire-net-2027">',
      '          <span class="badge-nouveau">PLF 2027</span>',
      `          <span class="bandeau-texte"><b>Et en 2027 ?</b><small>Brut 10 000 → net ${montant(r10.net)} en 2026, ${montant(r27.net)} en 2027 (+${montant(ecart27)}/mois · +${montant(ecartAn27)}/an)</small></span>`,
      '          <span class="bandeau-cta">Comparer<span class="bandeau-fleche" aria-hidden="true">→</span></span>',
      '        </a>',
    ].join('\n'),
    'CHIFFRES',
  );

  console.log(
    `CHIFFRES OK (barème 2026) : oracles ≤ ${TOL} MAD (SNI 10 000 → ${montant(r10.sni)}, IR ${montant(r10.irNet)}, net ${montant(r10.net)} ; écart 2027 +${montant(ecart27)}/mois) · 6 régions stampées dans ${FICHIER}`,
  );
} finally {
  await vite.close();
}
