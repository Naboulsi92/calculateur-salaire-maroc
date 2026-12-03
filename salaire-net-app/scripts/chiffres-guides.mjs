// Build 7/7 — chiffres du hub /guides sortis du moteur, JAMAIS de la main.
// Câblé AVANT `npm run seo` dans `npm run build` :
//   1) calcul.ts / heuresSupp.ts / baremes.ts / format.ts chargés via l'API Vite
//      (SSR) : le hub et les pages qu'il liste partagent le même moteur ;
//   2) oracles du build 7/7 (03/12/2026) re-vérifiés à ≤ 0,02 MAD — divergence
//      = build mort avant toute écriture ;
//   3) régions CHIFFRES:* stampées (H1, tampon, 2 lignes outils, 6 lignes
//      guides, bandeau simulateur) ;
//   4) anti-drift : chaque chiffre d'accroche de la FAQ et de la prose doit
//      coïncider avec le moteur, et les 8 liens doivent couvrir exactement les
//      pages de la vague (ADR 0001).
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { insideRoot, region } from './regions.mjs';
import {
  ANNEE,
  ANNEE_CIBLE,
  PAGE_8000,
  PAGE_10000,
  PAGE_BAREME_2026,
  PAGE_BAREME_2027,
  PAGE_COMPARATEUR,
  PAGE_GUIDES,
  PAGE_HEURES_SUPP,
  PAGE_HOME,
  PAGE_SMIG,
} from './site.mjs';

const FICHIER = PAGE_GUIDES.fichier;
const TOL = 0.02; // MAD — tolérance build 7/7

const vite = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

try {
  const { calcMensuel, round2 } = await vite.ssrLoadModule('/src/calcul.ts');
  const { calcHeuresSupp } = await vite.ssrLoadModule('/src/heuresSupp.ts');
  const { montant } = await vite.ssrLoadModule('/src/format.ts');
  const { BAREMES, SMIG_MENSUEL } = await vite.ssrLoadModule('/src/baremes.ts');

  /** Profil courant (même que les pages F6, barèmes et SMIG) : panier 500 +
   *  transport 500, AMO, sans CIMR ni personne à charge, sans ancienneté. */
  const PROFIL = {
    dateEmbauche: '',
    panier: 500,
    transport: 500,
    amoOui: true,
    tauxCimr: 0,
    nbCharges: 0,
  };
  const resultat = (brutBase, annee = ANNEE) =>
    calcMensuel({ ...PROFIL, brutBase, annee });
  const netPour = (brutBase, annee = ANNEE) => resultat(brutBase, annee).net;
  const brutPourNet = (vise) => {
    let lo = 0;
    let hi = 600000;
    for (let i = 0; i < 90; i++) {
      const m = (lo + hi) / 2;
      if (netPour(m) < vise) lo = m;
      else hi = m;
    }
    return round2((lo + hi) / 2);
  };

  /** Assertion d'oracle : divergence > TOL = build mort, rien n'est stampé. */
  const proche = (calcule, oracle, label) => {
    if (Math.abs(calcule - oracle) > TOL) {
      throw new Error(
        `Oracle divergent ${label} : moteur ${calcule} vs oracle ${oracle} (tolérance ${TOL} MAD) — STOP, griller avant d'écrire la page.`,
      );
    }
  };

  // ---------------------------------------------------------------------------
  // 1) Oracles du build 7/7 (03/12/2026) — les mêmes que les pages listées.
  // ---------------------------------------------------------------------------
  const r10 = resultat(10000);
  const r27 = resultat(10000, ANNEE_CIBLE);
  const brut8000 = brutPourNet(8000);
  const brut10000 = brutPourNet(10000);
  const rSmig = resultat(SMIG_MENSUEL);
  const hs = calcHeuresSupp({
    brutBase: 10000,
    heures: { jour25: 10 },
    indemnites: 1000,
    annee: ANNEE,
  });

  proche(r10.net, 9903.64, 'net pour 10 000 MAD brut (2026)');
  proche(r10.irNet, 601.56, 'IR net pour 10 000 MAD brut (2026)');
  proche(r10.sni, 7005.2, 'SNI pour 10 000 MAD brut (2026)');
  proche(r27.net, 10346.35, 'net pour 10 000 MAD brut (2027)');
  proche(r27.irNet, 158.85, 'IR net pour 10 000 MAD brut (2027)');
  proche(round2(r27.net - r10.net), 442.71, 'écart de net 2026 → 2027');
  proche(brut8000, 7671.06, 'brut pour 8 000 MAD net');
  proche(brut10000, 10126.92, 'brut pour 10 000 MAD net');
  proche(SMIG_MENSUEL, 3422.72, 'SMIG mensuel 2026');
  proche(rSmig.net, 4192.03, 'net au SMIG (panier + transport)');
  proche(hs.totalHS, 654.5, 'total HS +25 % sur 10 000 MAD');
  proche(hs.gainNet, 496.89, 'gain net des 10 HS à +25 %');

  if (BAREMES[ANNEE].statut !== 'en-vigueur') {
    throw new Error(`Barème ${ANNEE} statut « ${BAREMES[ANNEE].statut} » — STOP.`);
  }
  if (BAREMES[ANNEE].irMensuel.length !== 6) {
    throw new Error(
      `Barème ${ANNEE} : ${BAREMES[ANNEE].irMensuel.length} tranches au lieu de 6 — STOP.`,
    );
  }
  if (BAREMES[ANNEE_CIBLE].statut !== 'projet') {
    throw new Error(
      `Barème ${ANNEE_CIBLE} statut « ${BAREMES[ANNEE_CIBLE].statut} » — STOP (PLF).`,
    );
  }
  if (BAREMES[ANNEE_CIBLE].irMensuel.length !== 5) {
    throw new Error(
      `Barème ${ANNEE_CIBLE} : ${BAREMES[ANNEE_CIBLE].irMensuel.length} tranches au lieu de 5 — STOP.`,
    );
  }

  // ---------------------------------------------------------------------------
  // 2) Les 8 lignes du hub : ordre ADR 0001 (outils puis guides), hrefs pris
  //    dans site.mjs — impossible de lister une page qui n'existe pas.
  //    PAGE_HOME expose `slug` (chaîne vide), les autres `chemin`.
  // ---------------------------------------------------------------------------
  const cheminDe = (page) => page.chemin ?? page.slug ?? '';
  const LIGNES = [
    {
      page: PAGE_HOME,
      titre: 'Simulateur brut → net',
      desc: 'Panier, transport, CIMR, charges de famille : le bulletin complet, ligne à ligne.',
      chiffre: montant(r10.net),
      unite: 'MAD net pour 10 000 de brut',
    },
    {
      page: PAGE_COMPARATEUR,
      titre: 'Comparateur 2026 → 2027',
      desc: "Les millésimes 2027–2031 du PLF, l'écart de net et le badge projet.",
      chiffre: `+${montant(round2(r27.net - r10.net))}`,
      unite: 'MAD/mois de plus en 2027',
    },
    {
      page: PAGE_8000,
      titre: 'Quel brut pour 8 000 MAD net ?',
      desc: "L'inversion brut ⇄ net, le bulletin et les pièges du brut affiché.",
      chiffre: montant(brut8000),
      unite: 'MAD de brut pour 8 000 net',
    },
    {
      page: PAGE_10000,
      titre: 'Quel brut pour 10 000 MAD net ?',
      desc: 'Même inversion pour 10 000 MAD net, avec le détail des cotisations.',
      chiffre: montant(brut10000),
      unite: 'MAD de brut pour 10 000 net',
    },
    {
      page: PAGE_BAREME_2026,
      titre: 'Barème IR 2026',
      desc: 'Six tranches, somme à déduire, frais professionnels : le barème en vigueur.',
      chiffre: montant(r10.irNet),
      unite: "MAD d'IR net sur 10 000 brut",
    },
    {
      page: PAGE_BAREME_2027,
      titre: 'Barème IR 2027 (PLF)',
      desc: 'Cinq tranches, FP 45 % : le barème du PLF, statut projet assumé.',
      chiffre: montant(r27.irNet),
      unite: "MAD d'IR net sur 10 000 brut (PLF)",
    },
    {
      page: PAGE_SMIG,
      titre: 'SMIG Maroc 2026',
      desc: '17,92 MAD/heure, le net au SMIG et la différence avec le SMAG.',
      chiffre: montant(SMIG_MENSUEL),
      unite: 'MAD/mois au SMIG 2026',
    },
    {
      page: PAGE_HEURES_SUPP,
      titre: 'Heures supplémentaires',
      desc: 'Majorations de 25 à 100 %, HS cotisables et imposables, net à payer.',
      chiffre: `+${montant(hs.gainNet)}`,
      unite: 'MAD de net pour 10 h à +25 %',
    },
  ];

  if (LIGNES.length !== 8) {
    throw new Error(`Hub : ${LIGNES.length} lignes au lieu de 8 — STOP.`);
  }
  const hrefs = LIGNES.map(({ page }) => `/${cheminDe(page)}`);
  if (new Set(hrefs).size !== hrefs.length) {
    throw new Error(`Hub : hrefs dupliqués (${hrefs.join(', ')}) — STOP.`);
  }
  if (hrefs.includes(`/${cheminDe(PAGE_GUIDES)}`)) {
    throw new Error('Hub : la page ne doit pas se lister elle-même — STOP.');
  }

  const ligne = ({ page, titre, desc, chiffre, unite }) => `            <li>
              <a href="/${cheminDe(page)}">
                <span class="guide-titre">${titre}</span>
                <span class="guide-desc">${desc}</span>
                <span class="guide-chiffre">${chiffre} <small>${unite}</small></span>
              </a>
            </li>`;

  // ---------------------------------------------------------------------------
  // 3) Stamping des régions CHIFFRES:* — montants au centime via format.ts.
  // ---------------------------------------------------------------------------
  region(FICHIER, 'H1', `Guides salaire et IR au Maroc ${ANNEE}`, 'CHIFFRES');
  region(
    FICHIER,
    'STAMP',
    `<span>${LIGNES.length} pages</span><strong>moteur ${ANNEE}</strong>`,
    'CHIFFRES',
  );
  region(
    FICHIER,
    'HUB-OUTILS',
    LIGNES.slice(0, 2).map(ligne).join('\n'),
    'CHIFFRES',
  );
  region(
    FICHIER,
    'HUB-GUIDES',
    LIGNES.slice(2).map(ligne).join('\n'),
    'CHIFFRES',
  );
  region(
    FICHIER,
    'BANDEAU',
    [
      '        <a class="bandeau" href="/">',
      '          <span class="badge-nouveau">Simulateur</span>',
      '          <span class="bandeau-texte"><b>Votre bulletin complet, au centime</b><small>Brut de base, panier, transport, CIMR, charges : le net déroulé ligne à ligne.</small></span>',
      '          <span class="bandeau-cta">Calculer<span class="bandeau-fleche" aria-hidden="true">→</span></span>',
      '        </a>',
    ].join('\n'),
    'CHIFFRES',
  );

  // ---------------------------------------------------------------------------
  // 4) Fanion anti-drift : FAQ (source site.mjs) et prose (hors régions) doivent
  //    porter les montants calculés. Une retouche manuelle casse le build.
  // ---------------------------------------------------------------------------
  const norm = (s) => s.replace(/[\s─]/g, '');
  const faq = PAGE_GUIDES.faq.map(({ a }) => a).join(' ');
  for (const [valeur, label] of [
    [montant(r10.net), 'net pour 10 000 brut (2026)'],
    [montant(r10.irNet), 'IR 2026 sur 10 000 brut'],
    [montant(brut8000), 'brut pour 8 000 net'],
    [montant(brut10000), 'brut pour 10 000 net'],
    [montant(r27.net), 'net pour 10 000 brut (2027)'],
    [montant(r27.irNet), 'IR 2027 sur 10 000 brut'],
    [montant(round2(r27.net - r10.net)), 'écart de net 2026 → 2027'],
    [montant(SMIG_MENSUEL), 'SMIG mensuel'],
    [montant(rSmig.net), 'net au SMIG'],
    [montant(hs.gainNet), 'gain net des HS'],
  ]) {
    if (!norm(faq).includes(norm(valeur))) {
      throw new Error(
        `FAQ de PAGE_GUIDES sans « ${valeur} » (${label}) — aligner scripts/site.mjs sur le moteur.`,
      );
    }
  }
  if (!/6 tranches/.test(faq) || !/5 tranches/.test(faq)) {
    throw new Error('FAQ de PAGE_GUIDES : « 6 tranches » et « 5 tranches » attendus — STOP.');
  }
  for (const [valeur, label] of [
    [montant(r10.net), 'ogDescription / net 10 000 (2026)'],
    [montant(SMIG_MENSUEL), 'ogDescription / SMIG'],
    [montant(hs.gainNet), 'ogDescription / gain HS'],
  ]) {
    if (!norm(PAGE_GUIDES.ogDescription).includes(norm(valeur))) {
      throw new Error(
        `ogDescription de PAGE_GUIDES sans « ${valeur} » (${label}) — aligner scripts/site.mjs sur le moteur.`,
      );
    }
  }

  const html = readFileSync(insideRoot(FICHIER), 'utf8')
    .replace(
      /<!-- (?:SEO|CHIFFRES):[A-Z0-9-]+:START -->[\s\S]*?<!-- (?:SEO|CHIFFRES):[A-Z0-9-]+:END -->/g,
      ' ',
    )
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
  const prose = norm(html);
  for (const [valeur, label] of [
    [montant(r10.net), 'net pour 10 000 brut (2026)'],
    [montant(brut8000), 'brut pour 8 000 net'],
    [montant(brut10000), 'brut pour 10 000 net'],
    [montant(hs.totalHS), 'total HS +25 %'],
    [montant(hs.gainNet), 'gain net des HS'],
    [montant(r10.irNet), 'IR 2026 sur 10 000 brut'],
    [montant(r27.net), 'net pour 10 000 brut (2027)'],
    [montant(r27.irNet), 'IR 2027 sur 10 000 brut'],
    [montant(round2(r27.net - r10.net)), 'écart de net 2026 → 2027'],
    [montant(SMIG_MENSUEL), 'SMIG mensuel'],
    [montant(rSmig.net), 'net au SMIG'],
  ]) {
    if (!prose.includes(norm(valeur))) {
      throw new Error(
        `Texte de ${FICHIER} sans « ${valeur} » (${label}) — aligner la page sur le moteur.`,
      );
    }
  }
  if (!/6 tranches/.test(html) || !/5 tranches/.test(html)) {
    throw new Error(`Texte de ${FICHIER} : « 6 tranches » et « 5 tranches » attendus — STOP.`);
  }

  // Chaque ligne doit être un lien réel vers une page de la vague (pas de
  // lien mort ajouté à la main hors des régions générées).
  const stampé = readFileSync(insideRoot(FICHIER), 'utf8');
  for (const href of hrefs) {
    if (!stampé.includes(`href="${href}"`)) {
      throw new Error(`Hub : lien manquant vers ${href} — STOP.`);
    }
  }

  console.log(
    `CHIFFRES OK (hub) : 8 pages liées, oracles ≤ ${TOL} MAD (10 000 → ${montant(r10.net)} net ; 8 000 net = ${montant(brut8000)} brut ; SMIG ${montant(SMIG_MENSUEL)} ; HS +${montant(hs.gainNet)}) · 5 régions stampées dans ${FICHIER}`,
  );
} finally {
  await vite.close();
}
