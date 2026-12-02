// Build 4/7 — chiffres de /bareme-ir-2027 sortis du moteur, JAMAIS de la main.
// Câblé AVANT `npm run seo` dans `npm run build` :
//   1) calcMensuel / impotTranche / format / baremes chargés via l'API Vite
//      (SSR) — la page statique et l'app partagent EXACTEMENT le même moteur
//      et les mêmes formatters (D2) ;
//   2) oracles du build 4/7 (02/12/2026) re-vérifiés à ≤ 0,02 MAD : toute
//      divergence STOPPE le build avant toute écriture (changement PLF
//      suspecté → griller, ne pas « coller à la main ») ;
//   3) régions CHIFFRES:* de bareme-ir-2027.html stampées (barème mensuel,
//      annuel, comparaison 2026 → 2027, exemple 10 000, frais professionnels,
//      exemples brut→net, bandeau comparateur).
// Le barème est la donnée du registre (BAREMES[2027]) : le script ne recopie
// aucun taux, il lit `irMensuel`, `irAnnuel` et `fp`.
//
// Garde-fou de bascule : le barème 2027 doit rester `statut: 'projet'` tant
// que la page affiche « PLF / non voté ». À la promulgation, suivre la
// checklist « Bascule vote / BO » du README puis passer ce garde-fou à
// 'en-vigueur' en même temps que les libellés de la page.
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { insideRoot, region } from './regions.mjs';
import { PAGE_BAREME_2027 } from './site.mjs';

const FICHIER = 'bareme-ir-2027.html';
const TOL = 0.02; // MAD — tolérance build 4/7
const IND = '                '; // indentation des lignes de tableau

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

try {
  const { calcMensuel, impotTranche, round2 } = await vite.ssrLoadModule('/src/calcul.ts');
  const { montant, court, entier } = await vite.ssrLoadModule('/src/format.ts');
  const { BAREMES, CNSS, AMO, FAMILLE } = await vite.ssrLoadModule('/src/baremes.ts');

  /** Profil courant (même que les pages F6 et /bareme-ir-2026) : panier 500 +
   * transport 500, AMO, sans CIMR ni personne à charge, sans ancienneté. */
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
  // 1) Garde-fou de statut + oracles (build 4/7, 02/12/2026).
  // ---------------------------------------------------------------------------
  const b27 = BAREMES[2027];
  if (!b27) throw new Error('Barème 2027 absent du registre — STOP.');
  if (b27.statut !== 'projet') {
    throw new Error(
      `Barème 2027 statut « ${b27.statut} » : la page /bareme-ir-2027 affiche encore « PLF / non voté ». ` +
        'Suivre la checklist « Bascule vote / BO » du README avant de re-stamper — STOP.',
    );
  }
  if (b27.irMensuel.length !== 5 || b27.irAnnuel.length !== 5 || b27.fp.length !== 1) {
    throw new Error(
      `Structure du barème 2027 inattendue : ${b27.irMensuel.length} tranches mensuelles, ${b27.irAnnuel.length} annuelles, ${b27.fp.length} tranche FP — STOP.`,
    );
  }

  const b26 = BAREMES[2026];
  if (!b26 || b26.statut !== 'en-vigueur') {
    throw new Error(`Barème 2026 absent ou non en vigueur (statut ${b26?.statut}) — STOP.`);
  }
  if (b26.irMensuel.length !== 6 || b26.irAnnuel.length !== 6 || b26.fp.length !== 2) {
    throw new Error(
      `Structure du barème 2026 inattendue : ${b26.irMensuel.length} tranches mensuelles, ${b26.irAnnuel.length} annuelles, ${b26.fp.length} tranches FP — STOP.`,
    );
  }

  const r10_26 = resultat(10000, 2026);
  const r10_27 = resultat(10000, 2027);
  proche(r10_27.sbi, 10000, 'SBI au brut 10 000 (2027)');
  proche(r10_27.fp, 2916.67, 'frais professionnels au brut 10 000 (2027)');
  proche(r10_27.cnss, 268.8, 'CNSS au brut 10 000 (2027)');
  proche(r10_27.amo, 226, 'AMO au brut 10 000 (2027)');
  proche(r10_27.sni, 6588.53, 'SNI au brut 10 000 (2027)');
  proche(r10_27.irNet, 158.85, 'IR net au brut 10 000 (2027)');
  proche(r10_27.net, 10346.35, 'net au brut 10 000 (2027)');
  if (r10_27.trancheIndex !== 1 || Math.abs(r10_27.tauxIR - 0.1) > 1e-9) {
    throw new Error(`Tranche 2027 attendue T2 · 10 %, obtenu ${r10_27.trancheLabel} — STOP.`);
  }
  const impot10 = impotTranche(r10_27.sni, b27.irMensuel);
  proche(impot10.brut, 158.85, 'IR brut 2027 (SNI 6 588,53)');
  if (impot10.tranche.label !== 'T2 · 10%') {
    throw new Error(`Tranche IR 2027 attendue « T2 · 10% », obtenu « ${impot10.tranche.label} » — STOP.`);
  }

  const ecart27 = round2(r10_27.net - r10_26.net);
  proche(ecart27, 442.71, 'écart mensuel 2027 vs 2026');
  const ecartAn27 = round2(r10_27.annual.net - r10_26.annual.net);
  proche(ecartAn27, 5312.52, 'écart annuel 2027 vs 2026');

  proche(resultat(5000, 2027).irNet, 0, 'IR 2027 au brut 5 000 (T1)');
  proche(resultat(6000, 2027).irNet, 0, 'IR 2027 au brut 6 000 (T1)');
  proche(resultat(8000, 2027).irNet, 0, 'IR 2027 au brut 8 000 (T1)');
  const r12_26 = resultat(12000, 2026);
  const r12_27 = resultat(12000, 2027);
  proche(r12_27.net - r12_26.net, 500, 'gain plateau au brut 12 000');
  proche(resultat(15000, 2027).irNet, 1568.35, 'IR 2027 au brut 15 000 (T4)');
  proche(resultat(20000, 2027).irNet, 3270.81, 'IR 2027 au brut 20 000 (T5)');
  proche(resultat(3422.72, 2027).net, 4192.03, 'net 2027 au SMIG');

  // ---------------------------------------------------------------------------
  // 2) Fanion « tout le texte chiffré vient du moteur » : la FAQ de
  //    PAGE_BAREME_2027 porte le SNI, l'IR, le net, les écarts et le seuil FP.
  //    L'assertion meurt si on édite la FAQ sans re-dériver (site.mjs reste
  //    aligné sur le moteur).
  // ---------------------------------------------------------------------------
  const norm = (s) => s.replace(/[\s─]/g, '');
  const faq = PAGE_BAREME_2027.faq.map(({ a }) => a).join(' ');
  const seuilFP = b27.fp[0].plafondAnnuel / b27.fp[0].taux;
  const fpTexte = (b) => b.fp.map((f) => `${court(f.taux * 100)} %`).join(' puis ');
  for (const [valeur, label] of [
    [montant(b27.irMensuel[0].au), 'exonération mensuelle 2027'],
    [entier(b27.irAnnuel[0].au), 'exonération annuelle 2027'],
    [montant(b27.irMensuel[1].du), 'borne basse T2 2027'],
    [montant(b27.irMensuel[1].au), 'borne haute T2 2027'],
    [montant(b27.irMensuel[1].deduction), 'déduction T2 2027'],
    [montant(b27.irMensuel[2].deduction), 'déduction T3 2027'],
    [montant(b27.irMensuel[3].deduction), 'déduction T4 2027'],
    [montant(b27.irMensuel[4].deduction), 'déduction T5 2027'],
    [entier(b27.irAnnuel[1].au), 'borne haute T2 annuelle 2027'],
    [entier(b27.irAnnuel[2].au), 'borne haute T3 annuelle 2027'],
    [entier(b27.irAnnuel[3].au), 'borne haute T4 annuelle 2027'],
    [fpTexte(b26), 'FP 2026 (35 % puis 25 %)'],
    [fpTexte(b27), 'FP 2027 (45 %)'],
    [entier(b27.fp[0].plafondAnnuel), 'plafond FP annuel 2027'],
    [montant(b27.fp[0].plafondAnnuel / 12), 'plafond FP mensuel 2027'],
    [montant(seuilFP), 'seuil FP annuel 2027'],
    [montant(seuilFP / 12), 'seuil FP mensuel 2027'],
    [montant(r10_27.sni), 'SNI 10 000 (2027)'],
    [montant(r10_27.irNet), 'IR 10 000 (2027)'],
    [montant(r10_27.net), 'net 10 000 (2027)'],
    [montant(r10_26.net), 'net 10 000 (2026)'],
    [montant(r10_26.irNet), 'IR 10 000 (2026)'],
    [montant(ecart27), 'écart mensuel 2027'],
    [montant(ecartAn27), 'écart annuel 2027'],
    [montant(r12_27.net - r12_26.net), 'gain plateau 12 000'],
  ]) {
    if (!norm(faq).includes(norm(valeur))) {
      throw new Error(
        `FAQ de PAGE_BAREME_2027 sans « ${valeur} » (${label}) — aligner scripts/site.mjs sur le moteur.`,
      );
    }
  }

  // ---------------------------------------------------------------------------
  // 3) Stamping des régions CHIFFRES:* — labels T1–T5 du registre (lexique
  //    CONTEXT.md), montants au centime via format.ts.
  // ---------------------------------------------------------------------------
  const lignesBareme = (tranches) =>
    tranches
      .map((t) => {
        const label = t.label.split('·')[0].trim();
        const bornes =
          t.au === Infinity ? `${montant(t.du)} et plus` : `${montant(t.du)} – ${montant(t.au)}`;
        return `${IND}<tr><td>${label}</td><td class="num mono">${bornes}</td><td class="num mono">${court(t.taux * 100)} %</td><td class="num mono">${montant(t.deduction)}</td></tr>`;
      })
      .join('\n');

  region(FICHIER, 'MENSUEL', lignesBareme(b27.irMensuel), 'CHIFFRES');
  region(FICHIER, 'ANNUEL', lignesBareme(b27.irAnnuel), 'CHIFFRES');

  // Comparaison 2026 → 2027 : bornes annuelles entières (table 3 colonnes,
  // lisible à 390 px) et taux FP issus des deux registres.
  const trancheAnnuelle = (b, taux) => {
    const t = b.irAnnuel.find((x) => Math.abs(x.taux - taux) < 1e-9);
    if (!t) throw new Error(`Tranche ${court(taux * 100)} % absente du barème ${b.annee} — STOP.`);
    return t;
  };
  const bornesEntier = (t) =>
    t.au === Infinity ? `${entier(t.du)} et plus` : `${entier(t.du)} – ${entier(t.au)}`;
  const ligneChange = (label, a, b) =>
    `${IND}<tr><td>${label}</td><td class="num mono">${a}</td><td class="num mono">${b}</td></tr>`;
  const t30_26 = trancheAnnuelle(b26, 0.3);
  if (b27.irAnnuel.some((x) => Math.abs(x.taux - 0.3) < 1e-9)) {
    throw new Error('La tranche 30 % existe encore en 2027 — STOP.');
  }
  region(
    FICHIER,
    'CHANGEMENTS',
    [
      ligneChange('Exonération annuelle', bornesEntier(b26.irAnnuel[0]), bornesEntier(b27.irAnnuel[0])),
      ligneChange('Tranche 10 % (annuelle)', bornesEntier(trancheAnnuelle(b26, 0.1)), bornesEntier(trancheAnnuelle(b27, 0.1))),
      ligneChange('Tranche 20 % (annuelle)', bornesEntier(trancheAnnuelle(b26, 0.2)), bornesEntier(trancheAnnuelle(b27, 0.2))),
      ligneChange('Tranche 30 % (annuelle)', bornesEntier(t30_26), 'supprimée'),
      ligneChange('Tranche 34 % (annuelle)', bornesEntier(trancheAnnuelle(b26, 0.34)), bornesEntier(trancheAnnuelle(b27, 0.34))),
      ligneChange('Tranche 37 % (annuelle)', bornesEntier(trancheAnnuelle(b26, 0.37)), bornesEntier(trancheAnnuelle(b27, 0.37))),
      ligneChange('Frais professionnels', fpTexte(b26), fpTexte(b27)),
    ].join('\n'),
    'CHIFFRES',
  );

  const fp27 = b27.fp[0];
  region(
    FICHIER,
    'FP',
    [
      `${IND}<tr><td>Sans seuil (taux unique)</td><td class="num mono">${court(fp27.taux * 100)} %</td><td class="num mono">${montant(fp27.plafondAnnuel)}</td><td class="num mono">${montant(fp27.plafondAnnuel / 12)}</td></tr>`,
    ].join('\n'),
    'CHIFFRES',
  );

  const minus = (n) => (n === 0 ? montant(0) : `−${montant(Math.abs(n))}`);
  region(
    FICHIER,
    'METHODE',
    [
      `${IND}<tr><td>SBI (brut de base + ancienneté)</td><td class="num mono">${montant(r10_27.sbi)}</td></tr>`,
      `${IND}<tr><td>Frais professionnels (${court(r10_27.tauxFP * 100)} %, déduction fiscale)</td><td class="num mono">${montant(r10_27.fp)}</td></tr>`,
      `${IND}<tr><td>CNSS (${court(CNSS.taux * 100)} %, plafonnée)</td><td class="num mono">${minus(r10_27.cnss)}</td></tr>`,
      `${IND}<tr><td>AMO (${court(AMO.taux * 100)} %)</td><td class="num mono">${minus(r10_27.amo)}</td></tr>`,
      `${IND}<tr class="strong"><td>SNI (assiette de l'IR)</td><td class="num mono">${montant(r10_27.sni)}</td></tr>`,
      `${IND}<tr><td>IR brut (${court(r10_27.tauxIR * 100)} % × SNI − ${montant(impot10.tranche.deduction)})</td><td class="num mono">${minus(impot10.brut)}</td></tr>`,
      `${IND}<tr><td>IR net (${r10_27.familleDed === 0 ? '0 personne à charge' : 'déduction famille'})</td><td class="num mono">${minus(r10_27.irNet)}</td></tr>`,
      `${IND}<tr class="net-row"><td>Net à payer</td><td class="num mono">${montant(r10_27.net)}</td></tr>`,
    ].join('\n'),
    'CHIFFRES',
  );

  /** Planche brut → net : SMIG, T1, T1, T1, T2 (forte), T4, T4, T5. */
  const PLANCHE = [3422.72, 5000, 6000, 8000, 10000, 12000, 15000, 20000];
  const resPlanche = PLANCHE.map((brut) => resultat(brut, 2027));
  region(
    FICHIER,
    'EXEMPLES',
    PLANCHE.map((brut, i) => {
      const rr = resPlanche[i];
      const ouvrant = brut === 10000 ? '<tr class="strong">' : '<tr>';
      const suffixe = brut === 3422.72 ? ' (SMIG)' : '';
      return `${IND}${ouvrant}<td>${montant(brut)}${suffixe}</td><td class="num mono">${montant(rr.sni)}</td><td class="num mono">${montant(rr.irNet)}</td><td class="num mono">${montant(rr.net)}</td></tr>`;
    }).join('\n'),
    'CHIFFRES',
  );

  region(
    FICHIER,
    'BANDEAU-COMPARATEUR',
    [
      '        <a class="bandeau" href="/salaire-net-2027">',
      '          <span class="badge-nouveau">Comparateur</span>',
      `          <span class="bandeau-texte"><b>2027 vs 2026, ligne à ligne</b><small>Brut 10 000 → net ${montant(r10_27.net)} en 2027, ${montant(r10_26.net)} en 2026 (+${montant(ecart27)}/mois · +${montant(ecartAn27)}/an)</small></span>`,
      '          <span class="bandeau-cta">Comparer<span class="bandeau-fleche" aria-hidden="true">→</span></span>',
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
    [montant(b27.irMensuel[0].au), 'exonération mensuelle'],
    [entier(b27.irAnnuel[0].au), 'exonération annuelle'],
    [court(b27.irMensuel[4].taux * 100), 'taux marginal 2027'],
    [court(b27.fp[0].taux * 100), 'taux FP 2027'],
    [entier(b27.fp[0].plafondAnnuel), 'plafond FP annuel'],
    [montant(b27.fp[0].plafondAnnuel / 12), 'plafond FP mensuel'],
    [montant(seuilFP), 'seuil FP annuel'],
    [montant(seuilFP / 12), 'seuil FP mensuel'],
    [montant(r10_27.net), 'net 10 000'],
    [montant(ecart27), 'écart mensuel 10 000'],
    [entier(b27.irAnnuel[4].du - 1), 'borne « et plus » annuelle'],
    [court(CNSS.taux * 100), 'taux CNSS'],
    [court(CNSS.plafond), 'plafond CNSS'],
    [court(AMO.taux * 100), 'taux AMO'],
    [court(FAMILLE.parPersonneMois), 'déduction famille mensuelle'],
    [court(FAMILLE.plafondMois), 'plafond famille mensuel'],
    [entier(b26.irAnnuel[0].au), 'exonération 2026 (comparaison)'],
    [bornesEntier(t30_26), 'tranche 30 % 2026 (comparaison)'],
    [fpTexte(b26), 'FP 2026 (comparaison)'],
  ]) {
    if (!prose.includes(norm(valeur))) {
      throw new Error(
        `Texte de ${FICHIER} sans « ${valeur} » (${label}) — aligner la page sur le moteur.`,
      );
    }
  }

  console.log(
    `CHIFFRES OK (barème 2027) : oracles ≤ ${TOL} MAD (SNI 10 000 → ${montant(r10_27.sni)}, IR ${montant(r10_27.irNet)}, net ${montant(r10_27.net)} ; écart 2026→2027 +${montant(ecart27)}/mois) · 7 régions stampées dans ${FICHIER}`,
  );
} finally {
  await vite.close();
}
