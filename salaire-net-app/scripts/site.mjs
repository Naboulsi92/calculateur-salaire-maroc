// D3 : source unique des métadonnées site/SEO.
// `npm run seo` propage vers index.html + salaire-net-2027.html (head, JSON-LD,
// FAQ, footer), public/robots.txt et public/sitemap.xml. Ne dupliquer aucune de
// ces valeurs ailleurs : éditer ici, puis `npm run seo`.

/** Domaine canonique (production Cloudflare Workers, custom domain). */
export const SITE_URL = 'https://calculateur-salaire.ma';

/** Cloudflare Web Analytics : token du site (dashboard → Analytics & Insights
 *  → Setup Web Analytics). Vider la chaîne = script non injecté. */
export const CF_WEB_ANALYTICS_TOKEN = '459376a51ea04058a85d25dc9b758bb9';

/** Fichier HTML de vérification Google Search Console (Property = Domain
 *  sc calculateur-salaire.ma, méthode HTML file). Vider = fichier non généré. */
export const GOOGLE_SITE_VERIFICATION = '';

/** Libellés des liens de 404.html (région SEO:FOOTER). */
export const LIEN_404_HOME = '← Simulateur 2026';
export const LIEN_404_COMPARATEUR = 'Comparateur 2027 vs 2026';

/** Millésime fiscal affiché et fraîcheur signalée aux moteurs. */
export const ANNEE = 2026;
/** I3/D12 — millésime cible du comparateur (PLF 2027, projet n° 60-26). */
export const ANNEE_CIBLE = 2027;

/** Fuseau de référence : le site parle du Maroc, pas du fuseau du runner CI. */
const FUSEAU = 'Africa/Casablanca';

const FORMAT_ISO = new Intl.DateTimeFormat('en-US', {
  timeZone: FUSEAU,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Date du jour (AAAA-MM-JJ) à l'heure du Maroc, quel que soit le build. */
export function dateDuJour(maintenant = new Date()) {
  const parties = FORMAT_ISO.formatToParts(maintenant);
  const valeur = (type) => parties.find((p) => p.type === type).value;
  return `${valeur('year')}-${valeur('month')}-${valeur('day')}`;
}

/** Date ISO → JJ/MM/AAAA (affichage éditorial français). */
export function dateFr(iso) {
  const [annee, mois, jour] = iso.split('-');
  return `${jour}/${mois}/${annee}`;
}

/** Dernière mise à jour éditoriale (lastmod sitemap + dateModified JSON-LD).
 *  Calculée à chaque `npm run seo` : plus aucune date morte à éditer à la main. */
export const DATE_MAJ = dateDuJour();

/** Questions visibles (.qa) ET graphe FAQPage : même source, pas de drift.
 * Exemples chiffrés issus du moteur (profil par défaut 2026 : panier 500,
 * transport 500, AMO oui, CIMR 0, 0 charge) — jamais de sommes « de tête ». */
export const FAQ = [
  {
    q: 'Comment calculer son salaire net au Maroc en 2026 ?',
    a: "Net = total des gains (salaire de base + prime d'ancienneté + panier + transport) − CNSS − AMO − CIMR − IR net. L'IR est assis sur le revenu net imposable (SNI) : salaire de base imposable moins les frais professionnels, puis abattements sociaux. Le simulateur déroule tout le calcul à l'écran, barèmes 2026 (LF 50-25).",
  },
  {
    q: 'Quels sont les taux CNSS et AMO en 2026 ?',
    a: "Part salariale : CNSS 4,48 % sur le salaire de base plafonné à 6 000 MAD/mois (soit 268,80 MAD au maximum) et AMO 2,26 % sans plafond. Un brut de 20 000 MAD paie donc exactement autant de CNSS qu'un brut de 6 000 MAD ; seule l'AMO continue de croître.",
  },
  {
    q: "Comment est calculé l'IR sur salaire au Maroc en 2026 ?",
    a: "On déduit d'abord les frais professionnels du salaire de base imposable : 35 % jusqu'à 78 000 MAD par an, 25 % au-delà, plafond global 35 000 MAD/an (2 916,67 MAD/mois). Le reste, moins les cotisations, forme le SNI, soumis à l'IR par 6 tranches de 0 % à 37 %, puis abattement de 600 MAD/an par personne à charge (plafond 3 600 MAD). Les frais professionnels ne sont pas prélevés du salaire : c'est une déduction fiscale qui baisse l'IR.",
  },
  {
    q: 'Le panier et le transport sont-ils imposables ?',
    a: "Non : ces indemnités versées en espèces sont exclues de toutes les bases (CNSS, AMO, CIMR, IR) tout en restant versées, donc elles s'ajoutent au net — celui-ci peut dépasser le brut. Exemple avec 6 000 MAD de brut, 500 MAD de panier et 500 MAD de transport : 6 579,37 MAD de net mensuel.",
  },
  {
    q: 'Quel net mensuel pour quel brut en 2026 ?',
    a: "Profil courant (panier 500 MAD + transport 500 MAD, AMO, sans CIMR ni personne à charge) : 6 000 MAD de brut → 6 579,37 MAD de net par mois (78 952,44 MAD/an) ; 10 000 de brut → 9 903,64 de net (118 843,68/an) ; 20 000 de brut → 16 508,39 de net (198 100,68/an). Au SMIG (3 422,72 MAD), le net ressort à 4 192,03 MAD.",
  },
];

// ---------------------------------------------------------------------------
// I3 — page comparateur (D12–D15) : métadonnées, FAQ 2027 et maillage.
// ---------------------------------------------------------------------------

/** FAQ dédiée 2027 (D14) : visible (.qa) ET graphe FAQPage — même source. */
export const FAQ_COMPARATEUR = [
  {
    q: "Qu'est-ce qui change pour le salaire net en 2027 ?",
    a: "Le PLF 2027 relève l'exonération d'IR de 40 000 à 60 000 DH/an, décale les tranches 10 % et 20 % vers le haut, supprime la tranche 30 % et porte les frais professionnels à 45 % (plafond 35 000 DH/an) dès le 1er janvier 2027.",
  },
  {
    q: 'Quel est le barème IR mensuel 2027 ?',
    a: 'Dérivé du barème annuel (÷ 12) : 0–5 000 DH 0 % ; 5 000,01–6 666,67 DH 10 % (déduction 500) ; 6 666,68–8 333,33 DH 20 % (1 166,67) ; 8 333,34–15 000 DH 34 % (2 333,33) ; au-delà de 15 000 DH 37 % (2 783,33).',
  },
  {
    q: 'Le PLF 2027 est-il voté ?',
    a: "Non : c'est un projet de loi (n° 60-26) déposé le 20/10/2026. Vote attendu d'ici mi-décembre 2026, publication au Bulletin officiel fin décembre. Les données restent indicatives jusqu'à la promulgation.",
  },
  {
    q: 'Combien vais-je gagner en 2027 ?',
    a: "Le gain est plafonné à environ +500 MAD/mois (le plafond des frais professionnels limite l'avantage au-delà). L'IR devient nul jusqu'à environ 8 375 MAD de brut mensuel. Saisissez votre profil dans le comparateur pour votre cas exact.",
  },
];

/** Métadonnées de la page comparateur. `fichier` = fichier dist (stamping) ;
 * `chemin` = URL publique servie par Cloudflare — SANS extension : le
 * html_handling par défaut (auto-trailing-slash) redirige /x.html (307) vers /x,
 * donc les canonical/sitemap/maillage désignent l'URL sans extension, seule
 * servie en 200. Audit OpenSEO 27/10/2026 (contradiction canonical/307). */
export const PAGE_COMPARATEUR = {
  fichier: 'salaire-net-2027.html',
  chemin: 'salaire-net-2027',
  titre: `Salaire net ${ANNEE_CIBLE} vs ${ANNEE} au Maroc — comparateur IR PLF ${ANNEE_CIBLE}`,
  description: `Comparez votre salaire net ${ANNEE_CIBLE} vs ${ANNEE} au Maroc : barèmes IR du PLF ${ANNEE_CIBLE}, exonération 60 000 DH, écart mensuel et annuel ligne à ligne. Gratuit.`,
  ogDescription: `Votre net ${ANNEE_CIBLE} vs ${ANNEE}, ligne à ligne : barèmes IR du PLF ${ANNEE_CIBLE}, frais professionnels 45 %, écart mensuel et annuel.`,
  ogImage: 'og-comparateur-1200x630.png',
  nomApp: `Comparateur Salaire Net ${ANNEE_CIBLE} vs ${ANNEE} (PLF ${ANNEE_CIBLE})`,
  faq: FAQ_COMPARATEUR,
};

// ---------------------------------------------------------------------------
// Build 1/7 (ticket 09) — page F6 « Quel brut pour 8 000 MAD de net ? ».
// Chiffres = oracles moteur (04/11/2026), re-vérifiés ≤ 0,02 MAD par
// scripts/chiffres-8000.mjs à chaque build ; FAQ wording lexiqué (CONTEXT.md).
// ---------------------------------------------------------------------------

/** FAQ dédiée F6 : visible (.qa) ET graphe FAQPage — même source. */
export const FAQ_8000 = [
  {
    q: 'Quel brut de base pour 8 000 MAD de net au Maroc ?',
    a: "7 671,06 MAD de brut de base avec le profil courant (panier 500, transport 500, AMO, sans CIMR ni personne à charge). Dans cette zone de revenu, le net dépasse le brut de base : panier et transport (1 000 MAD ici) s'ajoutent au bulletin sans entrer dans les bases de cotisations ni d'impôt. Avec un CIMR ou des enfants à charge, le brut nécessaire baisse : recalculez votre cas dans le simulateur complet.",
  },
  {
    q: 'Pourquoi le net est-il supérieur au brut de base ?',
    a: "Parce que panier et transport (1 000 MAD ici) s'ajoutent au bulletin sans entrer dans les bases CNSS, AMO ni IR. À ce niveau de revenu, l'IR devient si faible que le net dépasse le brut de base.",
  },
  {
    q: 'Et en 2027 pour viser 8 000 MAD de net ?',
    a: "Le PLF 2027 (projet n° 60-26) supprime la tranche à 30 % et exonère jusqu'à 60 000 MAD/an : l'IR tombe à zéro jusqu'à environ 8 375 MAD de brut de base. Le même net de 8 000 MAD s'obtiendra alors avec un brut de base plus bas — comparez les deux millésimes dans le comparateur 2027.",
  },
];

export const PAGE_8000 = {
  fichier: 'salaire-net-8000.html',
  chemin: 'salaire-net-8000',
  titre: 'Salaire net 8 000 MAD : quel brut ? (Maroc 2026)',
  description:
    'Le brut de base pour 8 000 MAD de net au Maroc en 2026 : bulletin inversé calculé au centime par le moteur (LF 50-25), CNSS, AMO, IR ligne à ligne, net annuel et table brut → net autour de 8 000.',
  ogDescription:
    "Votre bulletin à l'envers : 8 000 MAD de net ⇒ 7 671,06 MAD de brut de base (LF 2026), CNSS, AMO, IR ligne à ligne.",
  ogImage: 'og-salaire-net-8000-1200x630.png',
  nomApp: 'Bulletin inversé 8 000 MAD net (Maroc 2026)',
  faq: FAQ_8000,
};

/** Pied de page F6 : maillage retour outils + textes + barèmes vérifiés (date
 * de VÉRIFICATION HUMAINE des barèmes, grillée au ticket 09 le 05/11 — le
 * build re-vérifie automatiquement les mêmes oracles à chaque déploiement ;
 * stampée par seo.mjs, forme inchangée du gabarit prod). */
export const FOOT_8000 = {
  maillage: [
    { href: '/', label: '← Simulateur 2026' },
    { href: '/salaire-net-2027', label: 'Comparateur PLF 2027' },
  ],
  textes: {
    url: 'https://www.tax.gov.ma',
    label: 'CGI/DGI',
    refs: 'LF 50-25 · PLF 2027 (projet n° 60-26)',
  },
  dateVerification: '05/11/2026',
};

/** Maillage entrant F6 (ADR §4) : lien contextuel home (guide) + croisé depuis
 * le comparateur — href verrouillé par site.test, ancres en prose des pages. */
export const LIEN_SNE8000 = {
  href: `/${PAGE_8000.chemin}`,
  label: 'Salaire net 8 000 MAD : quel brut ?',
};

// ---------------------------------------------------------------------------
// Build 2/7 (ticket 10) — page F6 « Quel brut pour 10 000 MAD de net ? ».
// Chiffres = oracles moteur (08/11/2026), re-vérifiés ≤ 0,02 MAD par
// scripts/chiffres-10000.mjs à chaque build ; FAQ wording lexiqué (CONTEXT.md).
// Particularité : ici le brut de base trouvé (10 126,92) DÉPASSE le net voulu
// (retenues ≈ 1 127 MAD > avantage panier/transport 1 000 MAD) — wording
// FAQ/note inversé par rapport à la page 8000.
// ---------------------------------------------------------------------------

/** FAQ dédiée F6 10000 : visible (.qa) ET graphe FAQPage — même source. */
export const FAQ_10000 = [
  {
    q: 'Quel brut de base pour 10 000 MAD de net au Maroc ?',
    a: "10 126,92 MAD de brut de base avec le profil courant (panier 500, transport 500, AMO, sans CIMR ni personne à charge). Contrairement à 8 000 MAD de net, le brut dépasse ici le net visé : à ce niveau, les retenues (CNSS plafonnée, AMO et IR à la tranche 30 %) dépassent l'avantage non imposable du panier et du transport (1 000 MAD). Avec un CIMR ou des enfants à charge, le brut nécessaire baisse : recalculez votre cas dans le simulateur complet.",
  },
  {
    q: 'Pourquoi le brut de base est-il supérieur au net visé ?',
    a: "Parce qu'à ce niveau de revenu les retenues pèsent plus que l'avantage non imposable : CNSS 268,80 + AMO 228,87 + IR net 629,26 font environ 1 127 MAD de retenues, contre 1 000 MAD de panier et transport hors bases. Sur la page 8 000 MAD de net, c'est l'inverse : les retenues y sont si faibles que le net dépasse le brut de base.",
  },
  {
    q: 'Et en 2027 pour viser 10 000 MAD de net ?',
    a: "Le PLF 2027 (projet n° 60-26) exonère jusqu'à environ 8 375 MAD de brut de base ; à 10 000 MAD, l'IR restant (158,85 MAD) est très inférieur à celui de 2026 (601,56 MAD). Le même net de 10 000 MAD demandera alors environ 9 606 MAD de brut au lieu de 10 127 — comparez les deux millésimes dans le comparateur 2027.",
  },
];

export const PAGE_10000 = {
  fichier: 'salaire-net-10000.html',
  chemin: 'salaire-net-10000',
  titre: 'Salaire net 10 000 MAD : quel brut ? (Maroc 2026)',
  description:
    'Le brut de base pour 10 000 MAD de net au Maroc en 2026 : bulletin inversé calculé au centime par le moteur (LF 50-25), CNSS, AMO, IR ligne à ligne, net annuel et table brut → net autour de 10 000.',
  ogDescription:
    "Votre bulletin à l'envers : 10 000 MAD de net ⇒ 10 126,92 MAD de brut de base (LF 2026), CNSS, AMO, IR ligne à ligne.",
  ogImage: 'og-salaire-net-10000-1200x630.png',
  nomApp: 'Bulletin inversé 10 000 MAD net (Maroc 2026)',
  faq: FAQ_10000,
};

/** Pied de page F6 10000 : maillage retour outils + textes + barèmes vérifiés
 * (date de VÉRIFICATION HUMAINE des barèmes du ticket 10, le 08/11 — les
 * mêmes oracles re-vérifiés automatiquement à chaque build ; stampée par
 * seo.mjs, forme inchangée du gabarit). */
export const FOOT_10000 = {
  maillage: [
    { href: '/', label: '← Simulateur 2026' },
    { href: '/salaire-net-2027', label: 'Comparateur PLF 2027' },
  ],
  textes: {
    url: 'https://www.tax.gov.ma',
    label: 'CGI/DGI',
    refs: 'LF 50-25 · PLF 2027 (projet n° 60-26)',
  },
  dateVerification: '08/11/2026',
};

/** Maillage entrant F6 10000 (ADR §4) : lien contextuel home (guide) + croisé
 * depuis le comparateur et la page 8000 (guide sœur) — href verrouillé par
 * site.test, ancres en prose des pages. */
export const LIEN_SNE10000 = {
  href: `/${PAGE_10000.chemin}`,
  label: 'Salaire net 10 000 MAD : quel brut ?',
};

// ---------------------------------------------------------------------------
// Build 3/7 (ticket 12) — page F2 « Barème IR 2026 » (LF 50-25).
// Chiffres = registre BAREMES[2026] + oracles moteur (02/12/2026), re-vérifiés
// ≤ 0,02 MAD par scripts/chiffres-bareme-2026.mjs à chaque build ; FAQ wording
// lexiqué (CONTEXT.md : SBI, SNI, T1–T6, FP = déduction fiscale).
// ---------------------------------------------------------------------------

/** FAQ dédiée F2 : visible (.qa) ET graphe FAQPage — même source. */
export const FAQ_BAREME_2026 = [
  {
    q: 'Quel est le barème IR 2026 au Maroc ?',
    a: "Six tranches mensuelles : 0 % jusqu'à 3 333,33 MAD de revenu net imposable (40 000 MAD/an), 10 % de 3 333,34 à 5 000, 20 % de 5 000,01 à 6 666,67, 30 % de 6 666,68 à 8 333,33, 34 % de 8 333,34 à 15 000, puis 37 % au-delà. Chaque tranche porte sa propre somme à déduire (333,33 · 833,33 · 1 500 · 1 833,33 · 2 283,33 MAD).",
  },
  {
    q: 'Comment calculer l’IR à partir du salaire brut en 2026 ?',
    a: "Du brut de base, on déduit les frais professionnels (35 % puis 25 %, plafonnés), la CNSS (4,48 % sur 6 000 MAD maximum), l'AMO (2,26 %) et la CIMR éventuelle : on obtient le SNI. L'IR brut = SNI × taux de la tranche − somme à déduire, puis on retire 50 MAD/mois par personne à charge (plafond 300 MAD). Exemple : 10 000 MAD de brut → SNI 7 005,20 → IR 601,56 → net 9 903,64 MAD.",
  },
  {
    q: 'Qu’est-ce que la somme à déduire du barème IR ?',
    a: "C'est le montant fixe soustrait au produit SNI × taux pour rendre le barème progressif : sans elle, un revenu de 6 000 MAD serait taxé à 20 % sur la totalité. La somme à déduire correspond à l'impôt déjà calculé sur les tranches inférieures. Exemple : SNI 7 005,20 × 30 % − 1 500 = 601,56 MAD d'IR.",
  },
  {
    q: 'Quels frais professionnels en 2026 ?',
    a: "35 % du salaire brut imposable annuel jusqu'à 78 000 MAD (soit 6 500 MAD/mois), puis 25 % au-delà, avec un plafond de 35 000 MAD/an (2 916,67 MAD/mois). C'est une déduction fiscale qui réduit le SNI, jamais une retenue prélevée du salaire : le plafond de 2 916,67 MAD/mois s'applique dès environ 11 666,67 MAD de SBI mensuel.",
  },
  {
    q: 'Le barème IR change-t-il en 2027 ?',
    a: "Oui, si le PLF 2027 (projet n° 60-26) est promulgué : exonération portée à 60 000 MAD/an, tranche à 30 % supprimée, frais professionnels à 45 % (plafond 35 000 MAD/an). Le barème 2026 reste en vigueur jusqu'au 31 décembre 2026 ; comparez les deux millésimes dans le comparateur 2027.",
  },
];

export const PAGE_BAREME_2026 = {
  fichier: 'bareme-ir-2026.html',
  chemin: 'bareme-ir-2026',
  titre: 'Barème IR 2026 Maroc : tranches, taux et somme à déduire',
  description:
    'Le barème IR 2026 au Maroc (LF 50-25) : les 6 tranches mensuelles et annuelles, taux, somme à déduire, frais professionnels et exemples calculés au centime.',
  ogDescription:
    "Les 6 tranches IR 2026, mensuelles et annuelles, avec somme à déduire — et le calcul complet jusqu'au net, ligne à ligne.",
  ogImage: 'og-bareme-ir-2026-1200x630.png',
  nomApp: 'Barème IR 2026 au Maroc (LF 50-25)',
  faq: FAQ_BAREME_2026,
};

/** Pied de page F2 : maillage retour outils + textes + barèmes vérifiés
 * (date de VÉRIFICATION HUMAINE du ticket 12, le 02/12 — le build re-vérifie
 * automatiquement les mêmes oracles à chaque déploiement). */
export const FOOT_BAREME_2026 = {
  maillage: [
    { href: '/', label: '← Simulateur 2026' },
    { href: '/salaire-net-2027', label: 'Comparateur PLF 2027' },
  ],
  textes: {
    url: 'https://www.tax.gov.ma',
    label: 'CGI/DGI',
    refs: 'LF 50-25 · CGI art. 73 · NC DGI 737',
  },
  dateVerification: '02/12/2026',
};

/** Maillage entrant F2 (ADR §4) : liens contextuels home + comparateur +
 * pages F6 (barème détaillé), href verrouillé par site.test. */
export const LIEN_BAREME_2026 = {
  href: `/${PAGE_BAREME_2026.chemin}`,
  label: 'Barème IR 2026 : tranches et somme à déduire',
};

// ---------------------------------------------------------------------------
// Build 4/7 — page F2 « Barème IR 2027 » (PLF n° 60-26, statut projet).
// Chiffres = registre BAREMES[2027] + oracles moteur (02/12/2026), re-vérifiés
// ≤ 0,02 MAD par scripts/chiffres-bareme-2027.mjs à chaque build ; FAQ wording
// lexiqué (CONTEXT.md : SBI, SNI, T1–T5, FP = déduction fiscale).
// Garde-fou : le script exige statut 'projet' — à la promulgation, suivre la
// checklist « Bascule vote / BO » du README avant de re-stamper.
// ---------------------------------------------------------------------------

/** FAQ dédiée F2 2027 : visible (.qa) ET graphe FAQPage — même source. */
export const FAQ_BAREME_2027 = [
  {
    q: 'Quel est le barème IR 2027 au Maroc ?',
    a: "Cinq tranches mensuelles : 0 % jusqu'à 5 000,00 MAD de revenu net imposable (60 000 MAD par an), 10 % de 5 000,01 à 6 666,67 (somme à déduire 500,00), 20 % de 6 666,68 à 8 333,33 (1 166,67), 34 % de 8 333,34 à 15 000,00 (2 333,33), puis 37 % au-delà (2 783,33). Le barème annuel correspondant exonère jusqu'à 60 000 MAD, puis taxe 60 001–80 000 à 10 %, 80 001–100 000 à 20 %, 100 001–180 000 à 34 % et le surplus à 37 %.",
  },
  {
    q: 'Le barème IR 2027 est-il déjà en vigueur ?',
    a: "Non. Le barème 2027 provient du projet de loi de finances n° 60-26, déposé au Parlement le 20/10/2026. Le vote est attendu d'ici mi-décembre 2026 et la publication au Bulletin officiel fin décembre : les montants de cette page restent indicatifs jusqu'à la promulgation. Le barème 2026 (LF 50-25) s'applique jusqu'au 31 décembre 2026.",
  },
  {
    q: 'Quels frais professionnels en 2027 ?',
    a: "Le PLF 2027 remplace les 35 % puis 25 % par un taux unique de 45 %, avec le même plafond de 35 000 MAD par an (2 916,67 MAD par mois). Ce plafond est atteint dès 77 777,78 MAD de SBI annuel, soit 6 481,48 MAD par mois : au-delà, la déduction fiscale n'augmente plus. Elle réduit le SNI, elle n'est jamais prélevée du salaire.",
  },
  {
    q: 'Combien gagne-t-on en 2027 par rapport à 2026 ?',
    a: "À 10 000 MAD de brut de base (profil courant : panier 500, transport 500, AMO, sans CIMR ni personne à charge), le SNI 2027 ressort à 6 588,53 MAD et le net à 10 346,35 MAD contre 9 903,64 MAD en 2026, soit +442,71 MAD par mois et +5 312,52 MAD par an. L'IR 2027 tombe à 158,85 MAD (tranche T2 à 10 %) contre 601,56 MAD en 2026. Le gain atteint 500,00 MAD par mois dès 12 000 MAD de brut, le plafond des frais professionnels limitant l'avantage au-delà.",
  },
  {
    q: 'Le barème IR change-t-il encore après 2027 ?',
    a: "Oui : le PLF trace une baisse progressive jusqu'en 2031, avec un barème définitif à quatre tranches. Le comparateur 2027–2031 permet de sélectionner chaque millésime et de mesurer l'écart de net, ligne à ligne. Ces barèmes restent des projections tant que les lois de finances correspondantes ne sont pas publiées.",
  },
];

export const PAGE_BAREME_2027 = {
  fichier: 'bareme-ir-2027.html',
  chemin: 'bareme-ir-2027',
  titre: `Barème IR ${ANNEE_CIBLE} Maroc : tranches et taux (PLF)`,
  description: `Le barème IR ${ANNEE_CIBLE} au Maroc (PLF n° 60-26, projet) : les 5 tranches mensuelles et annuelles, taux, somme à déduire, frais professionnels 45 % et exemples calculés au centime.`,
  ogDescription: `Les 5 tranches IR ${ANNEE_CIBLE} du PLF, mensuelles et annuelles, avec somme à déduire — et le calcul complet jusqu'au net, ligne à ligne.`,
  ogImage: 'og-bareme-ir-2027-1200x630.png',
  nomApp: `Barème IR ${ANNEE_CIBLE} au Maroc (PLF 60-26)`,
  faq: FAQ_BAREME_2027,
};

/** Pied de page F2 2027 : maillage outils + barème 2026 (millésime en
 *  vigueur) + textes du PLF. La date est celle de la vérification humaine des
 *  oracles (02/12/2026) ; le build re-vérifie automatiquement à chaque run. */
export const FOOT_BAREME_2027 = {
  maillage: [
    { href: '/', label: '← Simulateur 2026' },
    { href: '/salaire-net-2027', label: 'Comparateur PLF 2027' },
    { href: '/bareme-ir-2026', label: 'Barème IR 2026' },
  ],
  textes: {
    url: 'https://www.tax.gov.ma',
    label: 'CGI/DGI',
    refs: 'PLF 2027 (projet n° 60-26) · art. 73-I · art. 59-I CGI',
  },
  dateVerification: '02/12/2026',
};

/** Maillage entrant F2 2027 (ADR §4) : home, comparateur, barème 2026 et
 *  guides F6 ; href verrouillé par site.test, ancres en prose des pages. */
export const LIEN_BAREME_2027 = {
  href: `/${PAGE_BAREME_2027.chemin}`,
  label: 'Barème IR 2027 (PLF) : tranches et taux',
};

// ---------------------------------------------------------------------------
// Build 5/7 — page F3 « SMIG Maroc » (URL evergreen, décret 2.25.983, BO 7469).
// Chiffres = constantes du registre (SMIG_MENSUEL, SMIG_ANNEE) + moteur pour le
// net au SMIG, re-vérifiés ≤ 0,02 MAD par scripts/chiffres-smig.mjs à chaque
// build ; les valeurs 2025 et le SMAG sont des constantes légales sourcées dans
// le script (le moteur ne les calcule pas). FAQ wording lexiqué (CONTEXT.md :
// brut de base, SBI, SNI, FP = déduction fiscale, net à payer).
// ---------------------------------------------------------------------------

/** FAQ dédiée F3 : visible (.qa) ET graphe FAQPage — même source. */
export const FAQ_SMIG = [
  {
    q: `Quel est le montant du SMIG au Maroc en ${ANNEE} ?`,
    a: `Le SMIG est de 17,92 MAD par heure, soit 3 422,72 MAD par mois sur la base de 191 heures, depuis le 1er janvier ${ANNEE} (décret n° 2.25.983, Bulletin officiel n° 7469). En 2025, il était de 17,10 MAD/heure et 3 266,10 MAD/mois : la revalorisation ${ANNEE} représente +0,82 MAD/heure et +156,62 MAD/mois, soit +4,80 %.`,
  },
  {
    q: 'Le SMIG est-il un salaire brut ou net ?',
    a: "Le SMIG est un brut de base : il fixe le minimum du salaire brut, pas le net à payer. Au SMIG, avec le profil courant (panier 500, transport 500, AMO, sans CIMR ni personne à charge), le net à payer ressort à 4 192,03 MAD. Sans panier ni transport, il tombe à 3 192,03 MAD : la CNSS (153,34 MAD) et l'AMO (77,35 MAD) sont retenues, mais l'IR est nul car le SNI (1 994,08 MAD) reste sous la première tranche.",
  },
  {
    q: 'Quelle est la différence entre le SMIG et le SMAG ?',
    a: "Le SMIG s'applique au secteur privé non agricole : 17,92 MAD/heure, soit 3 422,72 MAD/mois sur 191 heures. Le SMAG s'applique au secteur agricole : 97,44 MAD/jour. Les deux minimums n'utilisent pas la même base (heure contre jour) et ne sont pas interchangeables : un salarié agricole ne peut pas convertir directement son SMAG en SMIG mensuel.",
  },
  {
    q: `Le SMIG augmente-t-il en ${ANNEE_CIBLE} ?`,
    a: `À ce stade, le projet de loi de finances ${ANNEE_CIBLE} ne comporte aucune mesure de revalorisation du SMIG : le montant de 3 422,72 MAD/mois reste la référence tant qu'un nouveau décret n'est pas publié. Le barème IR ${ANNEE_CIBLE} change (exonération portée à 60 000 MAD/an, frais professionnels à 45 %), mais au SMIG le SNI ${ANNEE_CIBLE} (1 651,81 MAD) reste sous la première tranche : l'IR reste nul et le net à payer inchangé à 4 192,03 MAD avec panier et transport.`,
  },
  {
    q: 'Comment vérifier le net de mon bulletin au SMIG ?',
    a: "Partez du brut de base (au moins 3 422,72 MAD), ajoutez le panier et le transport, puis retirez la CNSS (4,48 % sur 6 000 MAD maximum), l'AMO (2,26 %), la CIMR éventuelle et l'IR net. Au SMIG, l'IR est nul : le net dépend surtout des indemnités et de la CIMR. Le simulateur recalcule votre cas exact avec vos personnes à charge et votre taux CIMR.",
  },
];

export const PAGE_SMIG = {
  fichier: 'smig-maroc.html',
  chemin: 'smig-maroc',
  titre: `SMIG Maroc ${ANNEE} : montant, horaire et salaire net`,
  description: `Le SMIG au Maroc en ${ANNEE} : 17,92 MAD/heure et 3 422,72 MAD/mois (décret 2.25.983, BO 7469), le calcul jusqu'au net à payer au SMIG et la différence avec le SMAG.`,
  ogDescription: `SMIG ${ANNEE} : 17,92 MAD/heure, 3 422,72 MAD/mois. Le net à payer au SMIG calculé par le moteur (4 192,03 MAD avec panier et transport) et la comparaison SMIG/SMAG.`,
  ogImage: 'og-smig-maroc-1200x630.png',
  nomApp: `SMIG Maroc ${ANNEE} — montant et salaire net`,
  faq: FAQ_SMIG,
};

/** Pied de page F3 : maillage outils + barèmes 2026/2027 + textes du décret.
 *  Date = vérification humaine des montants (02/12/2026), re-vérifiée par le
 *  build à chaque run. */
export const FOOT_SMIG = {
  maillage: [
    { href: '/', label: '← Simulateur 2026' },
    { href: '/salaire-net-2027', label: 'Comparateur PLF 2027' },
    { href: '/bareme-ir-2026', label: 'Barème IR 2026' },
    { href: '/bareme-ir-2027', label: 'Barème IR 2027' },
  ],
  textes: {
    url: 'https://www.tax.gov.ma',
    label: 'CGI/DGI',
    refs: 'Décret 2.25.983 · BO 7469 · CGI art. 73',
  },
  dateVerification: '02/12/2026',
};

/** Maillage entrant F3 (ADR §4) : home, comparateur, barèmes et guides F6 ;
 *  href verrouillé par site.test, ancres en prose des pages. */
export const LIEN_SMIG = {
  href: `/${PAGE_SMIG.chemin}`,
  label: 'SMIG Maroc : montant et salaire net',
};

// ---------------------------------------------------------------------------
// Build 6/7 — page F4 « Heures supplémentaires » (art. 184, 198, 201-202 du
// Code du travail ; décret 2-04-570, BO 5280). Première page outil HS → net :
// quatre majorations (25 / 50 / 50 / 100 %), taux horaire sur 191 h, HS
// cotisables et imposables. Chiffres = src/heuresSupp.ts (composition read-only
// du moteur), re-vérifiés ≤ 0,02 MAD par scripts/chiffres-heures-supp.mjs à
// chaque build. FAQ wording lexiqué (CONTEXT.md : brut de base, SBI, SNI, FP =
// déduction fiscale, net à payer).
// ---------------------------------------------------------------------------

/** FAQ dédiée F4 : visible (.qa) ET graphe FAQPage — même source. */
export const FAQ_HEURES_SUPP = [
  {
    q: 'Combien rapportent 10 heures supplémentaires à 10 000 MAD de brut ?',
    a: "À 10 000 MAD de brut de base (52,36 MAD/h), dix heures de jour en semaine à +25 % rapportent 654,50 MAD de brut. Le net à payer passe de 9 903,64 à 10 400,53 MAD, soit +496,89 MAD : l'AMO prélève 14,79 MAD de plus et l'IR 142,82 MAD, tandis que la CNSS reste plafonnée à 268,80 MAD. À +50 %, le gain net monte à 596,26 MAD ; à +100 %, à 795,01 MAD.",
  },
  {
    q: 'Quelles majorations pour les heures supplémentaires au Maroc ?',
    a: "L'article 201 du Code du travail prévoit quatre cas : +25 % entre 6 h et 21 h un jour ouvrable, +50 % entre 21 h et 6 h, +50 % le jour du repos hebdomadaire entre 6 h et 21 h, et +100 % le jour du repos entre 21 h et 6 h. La majoration du repos reste due même si un repos compensateur est accordé. Au SMIG, le taux horaire passe ainsi de 17,92 à 22,40 MAD (+25 %), 26,88 MAD (+50 %) ou 35,84 MAD (+100 %).",
  },
  {
    q: 'Les heures supplémentaires sont-elles cotisables et imposables ?',
    a: "Oui : elles s'ajoutent au brut du mois et suivent le régime du salaire. Elles entrent dans l'assiette de la CNSS (4,48 %, plafond 6 000 MAD/mois), de l'AMO (2,26 %) et de l'IR, après frais professionnels. Elles sont payées avec le salaire du mois (article 198). Le panier et le transport, eux, restent hors bases : ils s'ajoutent au net sans être majorés ni cotisés.",
  },
  {
    q: 'Quel est le contingent annuel d’heures supplémentaires ?',
    a: "La durée légale est de 44 heures par semaine, soit 2 288 heures par an dans les activités non agricoles (article 184). Le contingent annuel est de 80 heures par salarié, porté à 100 heures après consultation des délégués des salariés (décret n° 2-04-570, Bulletin officiel n° 5280). En paie, le taux horaire est couramment calculé sur 191 heures par mois (2 288 ÷ 12 ≈ 190,67).",
  },
  {
    q: 'Quel net pour les heures supplémentaires en 2027 ?',
    a: "Le PLF 2027 (projet n° 60-26) ne modifie pas les majorations de l'article 201 : elles restent de 25 % à 100 %. Seul l'IR change. À 10 000 MAD de brut avec dix heures à +25 %, le net 2027 ressort à 10 865,93 MAD contre 10 400,53 MAD en 2026, et le gain net des heures passe de 496,89 à 519,58 MAD. Ces montants restent indicatifs jusqu'à la publication du barème au Bulletin officiel.",
  },
];

export const PAGE_HEURES_SUPP = {
  fichier: 'heures-supplementaires.html',
  chemin: 'heures-supplementaires',
  titre: `Heures supplémentaires Maroc ${ANNEE} : calcul et net à payer`,
  description: `Le calcul des heures supplémentaires au Maroc en ${ANNEE} : majorations de 25 % à 100 % (art. 201), taux horaire, HS cotisables et imposables, net à payer calculé au centime.`,
  ogDescription:
    '10 heures à +25 % sur 10 000 MAD : 654,50 MAD de HS, +496,89 MAD de net. Taux horaire, majorations 25–100 % et net calculé au centime.',
  ogImage: 'og-heures-supplementaires-1200x630.png',
  nomApp: `Heures supplémentaires Maroc ${ANNEE} — calcul et net`,
  faq: FAQ_HEURES_SUPP,
};

/** Pied de page F4 : maillage outils + barème 2026 + SMIG + textes du Code du
 *  travail. Date = vérification humaine des références et oracles (03/12/2026),
 *  re-vérifiée automatiquement par le build à chaque run. */
export const FOOT_HEURES_SUPP = {
  maillage: [
    { href: '/', label: '← Simulateur 2026' },
    { href: '/salaire-net-2027', label: 'Comparateur PLF 2027' },
    { href: '/bareme-ir-2026', label: 'Barème IR 2026' },
    { href: '/smig-maroc', label: 'SMIG Maroc 2026' },
  ],
  textes: {
    url: 'https://www.tax.gov.ma',
    label: 'CGI/DGI',
    refs: 'Code du travail art. 184, 198, 201-202 · décret 2-04-570 · CGI art. 73',
  },
  dateVerification: '03/12/2026',
};

/** Maillage entrant F4 (ADR §4) : home, comparateur, barèmes 2026/2027, SMIG
 *  et guides F6 ; href verrouillé par site.test, ancres en prose des pages. */
export const LIEN_HEURES_SUPP = {
  href: `/${PAGE_HEURES_SUPP.chemin}`,
  label: 'Heures supplémentaires : calcul et net',
};

// ---------------------------------------------------------------------------
// Build 7/7 — hub `/guides` : une ligne par outil et par guide, chiffre
// d'accroche moteur. Construit en dernier (ADR 0001 §2) quand la liste est
// complète ; la 3e pill « Guides » du sélecteur n'existe qu'à partir d'ici.
// Chiffres = src/calcul.ts + src/heuresSupp.ts, re-vérifiés ≤ 0,02 MAD par
// scripts/chiffres-guides.mjs à chaque build. FAQ wording lexiqué (CONTEXT.md).
// ---------------------------------------------------------------------------

/** FAQ dédiée au hub : visible (.qa) ET graphe FAQPage — même source. */
export const FAQ_GUIDES = [
  {
    q: 'Quelle page lire pour calculer mon salaire net au Maroc ?',
    a: "Commencez par le simulateur : avec le profil courant (panier 500, transport 500, AMO, sans CIMR ni personne à charge), 10 000 MAD de brut donnent 9 903,64 MAD de net. Les guides de montant répondent à l'inverse : 7 671,06 MAD de brut pour 8 000 MAD de net, 10 126,92 MAD de brut pour 10 000 MAD de net. Les barèmes expliquent le détail de l'IR, le SMIG fixe le plancher et l'outil heures supplémentaires chiffre les majorations.",
  },
  {
    q: 'Les chiffres de ces guides sont-ils à jour en 2026 ?',
    a: "Oui : chaque montant est recalculé par le moteur de paie à chaque build, avec une tolérance de 0,02 MAD. Le barème 2026 (LF 50-25) compte 6 tranches, le SMIG 2026 est de 3 422,72 MAD/mois (décret n° 2.25.983) et les majorations d'heures supplémentaires suivent l'article 201 du Code du travail. Au SMIG, le net à payer avec panier et transport ressort à 4 192,03 MAD. Les pages 2027 signalent explicitement leur statut de projet tant que le PLF n'est pas publié.",
  },
  {
    q: 'Pourquoi deux pages de barème IR, 2026 et 2027 ?',
    a: "Parce que ce sont deux droits différents : le barème 2026 (LF 50-25) est en vigueur, tandis que le barème 2027 vient du PLF n° 60-26, encore non voté. Le premier garde 6 tranches et des frais professionnels à 35 %, le second passe à 5 tranches et 45 %. Sur 10 000 MAD de brut, l'IR net est de 601,56 MAD en 2026 contre 158,85 MAD en 2027, et le net ressort à 9 903,64 MAD contre 10 346,35 MAD, soit +442,71 MAD/mois — un écart indicatif jusqu'à la publication au Bulletin officiel.",
  },
  {
    q: 'Quelle différence entre brut, net et net à payer ?',
    a: "Le brut de base est le salaire contractuel avant cotisations ; le brut total (SBI) y ajoute les éléments imposables comme les heures supplémentaires. Le net est ce qui reste après CNSS, AMO, CIMR et IR. Le net à payer ajoute les indemnités hors assiette (panier, transport) : avec 10 000 MAD de brut de base, 500 MAD de panier et 500 MAD de transport, il ressort à 9 903,64 MAD. Les frais professionnels, eux, sont une déduction fiscale, pas une retenue.",
  },
  {
    q: 'Les guides remplacent-ils le simulateur ?',
    a: "Non : ils expliquent et donnent des repères, le simulateur calcule votre cas exact. Vous y saisissez votre brut de base, votre panier, votre transport, votre CIMR et vos personnes à charge ; le net est déroulé ligne à ligne. Pour les heures supplémentaires, l'outil dédié applique les quatre majorations de l'article 201 au taux horaire sur 191 heures : 10 heures à +25 % sur 10 000 MAD ajoutent par exemple 496,89 MAD de net.",
  },
];

export const PAGE_GUIDES = {
  fichier: 'guides.html',
  chemin: 'guides',
  titre: `Guides salaire Maroc ${ANNEE} : brut, net, IR et SMIG`,
  description: `Les 6 guides et 2 outils du site : brut pour 8 000 ou 10 000 MAD net, barèmes IR ${ANNEE} et ${ANNEE_CIBLE}, SMIG, heures supplémentaires. Chaque montant sort du moteur de paie.`,
  ogDescription:
    '10 000 MAD brut → 9 903,64 MAD net · SMIG 3 422,72 MAD/mois · 10 h supplémentaires → +496,89 MAD. Tous les guides et outils, chiffrés par le même moteur.',
  ogImage: 'og-guides-1200x630.png',
  nomApp: `Guides salaire et IR Maroc ${ANNEE}`,
  faq: FAQ_GUIDES,
};

/** Pied de page du hub : maillage outils + barème + SMIG + HS. Date =
 *  vérification humaine des références et oracles (03/12/2026). */
export const FOOT_GUIDES = {
  maillage: [
    { href: '/', label: '← Simulateur 2026' },
    { href: '/salaire-net-2027', label: 'Comparateur PLF 2027' },
    { href: '/bareme-ir-2026', label: 'Barème IR 2026' },
    { href: '/smig-maroc', label: 'SMIG Maroc 2026' },
    { href: '/heures-supplementaires', label: 'Heures supplémentaires' },
  ],
  textes: {
    url: 'https://www.tax.gov.ma',
    label: 'CGI/DGI',
    refs: 'LF 50-25 · CGI art. 73 · Code du travail art. 201 · décret 2.25.983',
  },
  dateVerification: '03/12/2026',
};

/** Lien de référence du hub (pill « Guides » + maillage interne). */
export const LIEN_GUIDES = {
  href: `/${PAGE_GUIDES.chemin}`,
  label: 'Tous les guides salaire et IR',
};

/** Métadonnées de la page principale (simulateur, millésime ANNEE). */
export const PAGE_HOME = {
  slug: '',
  titre: `Calcul Salaire Brut Net Maroc ${ANNEE} – Simulateur IR`,
  description: `Simulez votre salaire net au Maroc en ${ANNEE} : brut → net mensuel et annuel, IR, CNSS, AMO, CIMR. Calculateur gratuit, 100 % local.`,
  ogDescription: `Brut → net, IR, CNSS, AMO, CIMR : simulation gratuite, règles ${ANNEE}.`,
  ogImage: 'og-calculateur-1200x630.png',
  nomApp: `Calculateur Salaire Brut/Net Maroc ${ANNEE}`,
  faq: FAQ,
};

/** D4/T4 — maillage : lien visible home → comparateur (footer stampé). */
export const LIEN_COMPARATEUR = {
  href: `/${PAGE_COMPARATEUR.chemin}`,
  label: `Salaire net ${ANNEE_CIBLE} vs ${ANNEE} — comparateur (PLF ${ANNEE_CIBLE})`,
};

/** D24 — bandeau d'entrée visible vers le comparateur (home, au-dessus du formulaire).
 * Exemple chiffré = vecteur moteur validé par golden test (brut 10 000 → +442,71). */
export const BANDEAU_COMPARATEUR = {
  badge: `PLF ${ANNEE_CIBLE}`,
  pitch: 'Votre net peut changer en 2027',
  exemple: 'Simulateur : brut 10 000 → +442,71 MAD/mois',
  cta: 'Comparer',
};

/** Pied de page du comparateur : disclaimer projet + retour simulateur. */
export const COMPARATEUR_FOOTER = {
  disclaimer: `Barèmes : PLF ${ANNEE_CIBLE} n° 60-26 (art. 247-XXXXVII, 59-I CGI) — projet, non voté`,
  lienRetour: { href: '/', label: `← Simulateur ${ANNEE}` },
  texteLegal: { label: 'CGI/DGI', url: 'https://www.tax.gov.ma' },
};

/** D26 — bandeau « projet non voté » du comparateur (région SEO:PROJET).
 * Bascule D19 : à la promulgation, éditer ici (actif: false + texte LF) puis
 * `npm run seo` — le stamp suit, pas de mécanisme parallèle. */
export const BANDEAU_PROJET = {
  titre: `Projet de loi non voté au ${dateFr(DATE_MAJ)}`,
  detail:
    "vote attendu d'ici mi-décembre 2026, publication au Bulletin officiel fin décembre. Barèmes du PLF (art. 247-XXXXVII & 59-I CGI) : indicatifs, susceptibles d'amendements.",
};

/** Références légales du pied de page. */
export const REFS_TEXTES = 'CGI/DGI · LF 60-24 · LF 50-25 · NC DGI 737 · Déc. 2.25.983 (BO 7469)';

/** Portails du pied de page. */
export const PORTAILS = [
  { nom: 'CNSS', url: 'https://www.cnss.ma' },
  { nom: 'DamanCom', url: 'https://damancom.ma' },
  { nom: 'CIMR', url: 'https://www.cimr.ma' },
];
