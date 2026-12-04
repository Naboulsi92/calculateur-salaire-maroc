import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ANNEE,
  ANNEE_CIBLE,
  BANDEAU_COMPARATEUR,
  BANDEAU_PROJET,
  COMPARATEUR_FOOTER,
  DATE_MAJ,
  dateDuJour,
  dateFr,
  FAQ,
  FAQ_8000,
  FAQ_10000,
  FAQ_BAREME_2026,
  FAQ_BAREME_2027,
  FAQ_GUIDES,
  FAQ_HEURES_SUPP,
  FAQ_SMIG,
  FOOT_8000,
  FOOT_10000,
  FOOT_BAREME_2026,
  FOOT_BAREME_2027,
  FOOT_GUIDES,
  FOOT_HEURES_SUPP,
  FOOT_SMIG,
  LIEN_BAREME_2026,
  LIEN_BAREME_2027,
  LIEN_COMPARATEUR,
  LIEN_GUIDES,
  LIEN_HEURES_SUPP,
  LIEN_SMIG,
  LIEN_SNE8000,
  LIEN_SNE10000,
  PAGE_8000,
  PAGE_10000,
  PAGE_BAREME_2026,
  PAGE_BAREME_2027,
  PAGE_COMPARATEUR,
  PAGE_GUIDES,
  PAGE_HEURES_SUPP,
  PAGE_HOME,
  PAGE_SMIG,
  PORTAILS,
  REFS_TEXTES,
  SITE_URL,
} from '../scripts/site.mjs';
import { calcMensuel, lignesPaie } from '../src/calcul';
import { BAREMES, SMIG_MENSUEL } from '../src/baremes';

const RACINE_APP = join(import.meta.dirname, '..');

/** Le JSON-LD servi doit être parsable : aucun commentaire HTML dans le
 * <script> (bug audit production : marqueurs SEO à l'intérieur du script). */
describe('JSON-LD servi — parsable par les moteurs (audit production)', () => {
  for (const [nom, page] of [
    ['index.html', PAGE_HOME],
    ['salaire-net-2027.html', PAGE_COMPARATEUR],
    ['salaire-net-8000.html', PAGE_8000],
    ['salaire-net-10000.html', PAGE_10000],
    ['bareme-ir-2026.html', PAGE_BAREME_2026],
    ['bareme-ir-2027.html', PAGE_BAREME_2027],
    ['smig-maroc.html', PAGE_SMIG],
    ['heures-supplementaires.html', PAGE_HEURES_SUPP],
    ['guides.html', PAGE_GUIDES],
  ] as const) {
    it(`${nom} : graphe WebApplication + FAQPage (${page.faq.length} questions)`, () => {
      const html = readFileSync(join(RACINE_APP, nom), 'utf8');
      const bloc = html.match(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
      );
      expect(bloc, 'bloc JSON-LD présent').not.toBeNull();
      const graphe = JSON.parse(bloc![1]); // lève si commentaire HTML dedans
      expect(graphe['@graph'].map((n: { '@type': string }) => n['@type'])).toEqual([
        'WebApplication',
        'FAQPage',
      ]);
      const faq = graphe['@graph'].find((n: { '@type': string }) => n['@type'] === 'FAQPage');
      expect(faq.mainEntity).toHaveLength(page.faq.length);
    });
  }
});

describe('contenu éditorial — enrichissement SEO 02/11', () => {
  const horsRegions = (html: string) =>
    html.replace(/<!-- SEO:[A-Z0-9-]+:START -->[\s\S]*?<!-- SEO:[A-Z0-9-]+:END -->/g, '');

  it('3 sections par page, HORS régions de stamping (survivent à npm run seo)', () => {
    const home = readFileSync(join(RACINE_APP, 'index.html'), 'utf8');
    const comp = readFileSync(join(RACINE_APP, 'salaire-net-2027.html'), 'utf8');
    for (const id of ['t-guide', 't-exemples', 't-2027-home']) {
      expect(home).toContain(`aria-labelledby="${id}"`);
    }
    for (const id of ['t-changements', 't-gains', 't-utilisation']) {
      expect(comp).toContain(`aria-labelledby="${id}"`);
    }
    expect(horsRegions(home).match(/card editorial/g)).toHaveLength(3);
    expect(horsRegions(comp).match(/card editorial/g)).toHaveLength(3);
  });
});

describe('site — source unique SEO (D3)', () => {
  it('URL et dates valides', () => {
    expect(SITE_URL.startsWith('https://')).toBe(true);
    expect(Number.isInteger(ANNEE)).toBe(true);
    expect(ANNEE_CIBLE).toBe(ANNEE + 1);
    expect(DATE_MAJ).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(dateDuJour(new Date('2026-11-27T10:00:00Z'))).toBe('2026-11-27');
    expect(dateDuJour(new Date('2026-11-27T23:30:00Z'))).toBe('2026-11-28'); // bascule à Casablanca
    expect(dateFr('2026-11-27')).toBe('27/11/2026');
  });

  it('FAQ : questions-réponses substantielles (body + JSON-LD)', () => {
    // Plancher, pas longueur exacte : la cohérence visible/JSON-LD est vérifiée
    // dynamiquement plus haut ; on ne veut pas casser ce test à chaque ajout.
    expect(FAQ.length).toBeGreaterThanOrEqual(4);
    for (const { q, a } of FAQ) {
      expect(q.length).toBeGreaterThan(10);
      expect(a.length).toBeGreaterThan(80); // anti one-liner (polish UX ③ 02/11)
    }
  });

  it('références et portails renseignés', () => {
    expect(REFS_TEXTES.length).toBeGreaterThan(10);
    expect(PORTAILS.length).toBeGreaterThan(0);
    for (const p of PORTAILS) {
      expect(p.url.startsWith('https://')).toBe(true);
    }
  });
});

describe('comparateur — source unique SEO page 2 (D12–D15)', () => {
  it('chemin public sans extension + fichier dist + titre à mot-clé + OG propre', () => {
    expect(PAGE_COMPARATEUR.chemin).toBe('salaire-net-2027');
    expect(PAGE_COMPARATEUR.fichier).toBe('salaire-net-2027.html');
    expect(PAGE_COMPARATEUR.titre).toContain(`Salaire net ${ANNEE_CIBLE} vs ${ANNEE}`);
    expect(PAGE_COMPARATEUR.titre).toContain('PLF');
    expect(PAGE_COMPARATEUR.description.length).toBeGreaterThanOrEqual(50);
    expect(PAGE_COMPARATEUR.ogImage).toBe('og-comparateur-1200x630.png');
    expect(PAGE_COMPARATEUR.nomApp).toContain('Comparateur');
  });

  it('FAQ 2027 : questions-réponses non vides (body + JSON-LD)', () => {
    // Plancher (même raison que la FAQ accueil : longueur = effet de bord, pas règle).
    expect(PAGE_COMPARATEUR.faq.length).toBeGreaterThanOrEqual(3);
    for (const { q, a } of PAGE_COMPARATEUR.faq) {
      expect(q.length).toBeGreaterThan(10);
      expect(a.length).toBeGreaterThan(20);
    }
  });

  it('statut projet assumé dans les contenus (PLF non voté)', () => {
    const tout = [
      PAGE_COMPARATEUR.description,
      ...PAGE_COMPARATEUR.faq.map(({ a }) => a),
      COMPARATEUR_FOOTER.disclaimer,
    ].join(' ');
    expect(tout).toContain('PLF');
    expect(tout).toContain('non voté');
  });

  it('maillage croisé home ↔ comparateur (D4)', () => {
    expect(LIEN_COMPARATEUR.href).toBe(`/${PAGE_COMPARATEUR.chemin}`);
    expect(LIEN_COMPARATEUR.label).toContain('comparateur');
    expect(COMPARATEUR_FOOTER.lienRetour.href).toBe('/');
    expect(COMPARATEUR_FOOTER.lienRetour.label).toContain('Simulateur');
  });

  it('bandeau visible home → comparateur (D24) : même cible que le maillage', () => {
    expect(BANDEAU_COMPARATEUR.badge).toBe(`PLF ${ANNEE_CIBLE}`);
    // Le pitch peut évoquer l'année ou le changement — l'intention doit rester lisible.
    expect(BANDEAU_COMPARATEUR.pitch).toMatch(/2027|changer/);
    expect(BANDEAU_COMPARATEUR.exemple).toMatch(/brut [\d\s]+ → \+[\d,]+ MAD\/mois$/);
    // Feedback 02/11 : le lien doit se lire comme un bouton → verbe d'action.
    expect(BANDEAU_COMPARATEUR.cta).toMatch(/[A-Za-zÀ-ÿ]/);
    const html = readFileSync(join(RACINE_APP, 'index.html'), 'utf8');
    expect(html).toContain('bandeau-cta');
    expect(html).toContain(BANDEAU_COMPARATEUR.cta);
  });

  it('OG images distinctes par page', () => {
    expect(PAGE_HOME.ogImage).toBe('og-calculateur-1200x630.png');
    expect(PAGE_HOME.ogImage).not.toBe(PAGE_COMPARATEUR.ogImage);
    expect(PAGE_HOME.faq).toBe(FAQ);
  });

  it('bandeau projet stampé (D26) : actif, daté, source unique de la bascule D19', () => {
    expect(BANDEAU_PROJET.titre).toContain('non voté');
    expect(BANDEAU_PROJET.titre).toContain(dateFr(DATE_MAJ));
    expect(BANDEAU_PROJET.detail).toContain('Bulletin officiel');
    expect(BANDEAU_PROJET.detail).toContain('PLF');
  });
});

describe('accueil millésimé — sélecteur 2026/2027 (ADR 0002)', () => {
  const home = readFileSync(join(RACINE_APP, 'index.html'), 'utf8');

  it('sélecteur présent, 2026 actif par défaut, 2027 en PLF', () => {
    expect(home).toContain('id="annee-chips"');
    expect(home).toMatch(/data-annee="2026"[^>]*aria-pressed="true"/);
    expect(home).toMatch(/data-annee="2027"[^>]*aria-pressed="false"/);
    expect(home).toContain('2027 · PLF');
  });

  it('note PLF masquée par défaut + lien vers le barème 2027', () => {
    expect(home).toMatch(/id="note-annee"[^>]*hidden/);
    expect(home).toContain('href="/bareme-ir-2027"');
  });
});

describe('F6 8000 — page « Bulletin renforcé » (ticket 09, build 1/7)', () => {
  const PAGE = 'salaire-net-8000.html';

  it('chemin public sans extension, titre mot-clé ≤ 59 car, OG image dédiée', () => {
    expect(PAGE_8000.chemin).toBe('salaire-net-8000');
    expect(PAGE_8000.fichier).toBe(PAGE);
    expect(PAGE_8000.titre).toContain('Salaire net 8 000 MAD');
    expect(PAGE_8000.titre).toContain('Maroc');
    expect(PAGE_8000.titre.length).toBeLessThanOrEqual(59);
    expect(PAGE_8000.description.length).toBeGreaterThanOrEqual(50);
    expect(PAGE_8000.ogImage).toBe('og-salaire-net-8000-1200x630.png');
    expect(
      new Set([
        PAGE_HOME.ogImage,
        PAGE_COMPARATEUR.ogImage,
        PAGE_8000.ogImage,
        PAGE_10000.ogImage,
        PAGE_BAREME_2026.ogImage,
        PAGE_SMIG.ogImage,
        PAGE_HEURES_SUPP.ogImage,
        PAGE_GUIDES.ogImage,
      ]).size,
    ).toBe(8);
    expect(PAGE_8000.nomApp).toContain('8 000');
  });

  it('FAQ F6 : 3 Q/R substantielles (double source body + JSON-LD)', () => {
    expect(FAQ_8000).toBe(PAGE_8000.faq); // même tableau : body et graphe ne peuvent diverger
    expect(PAGE_8000.faq.length).toBeGreaterThanOrEqual(3);
    for (const { q, a } of PAGE_8000.faq) {
      expect(q.length).toBeGreaterThan(10);
      expect(a.length).toBeGreaterThan(80); // anti one-liner (même plancher que les autres pages)
    }
  });

  it('lexique (CONTEXT.md) : « brut de base » partout, jamais « palier »', () => {
    const tout = [
      PAGE_8000.titre,
      PAGE_8000.description,
      PAGE_8000.ogDescription,
      ...FAQ_8000.map(({ q, a }) => `${q} ${a}`),
    ].join(' ');
    expect(tout).toContain('brut de base');
    expect(tout).not.toMatch(/palier/i);
  });

  it('régions CHIFFRES constituées : 3 count-up data-n, 4 régions présentes', () => {
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    for (const reg of ['TUILES', 'BULLETIN', 'BANDEAU-2027', 'VERIF']) {
      expect(html).toContain(`CHIFFRES:${reg}:START`);
    }
    expect(html.match(/data-n="/g)).toHaveLength(3);
    expect(html).toContain('>Net à payer</td>');
  });

  it('maillage entrant (ADR §4) : home + comparateur pointent la page, retour outils', () => {
    expect(LIEN_SNE8000.href).toBe(`/${PAGE_8000.chemin}`);
    expect(LIEN_SNE8000.label).toContain('8 000');
    const home = readFileSync(join(RACINE_APP, 'index.html'), 'utf8');
    const comp = readFileSync(join(RACINE_APP, 'salaire-net-2027.html'), 'utf8');
    const page = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    expect(home).toContain(`href="${LIEN_SNE8000.href}"`);
    expect(comp).toContain(`href="${LIEN_SNE8000.href}"`);
    // Sortants : bandeau PLF 2027 + retour simulateur (footer stampé).
    expect(page).toContain('href="/salaire-net-2027"');
    expect(page).toContain('href="/"');
  });

  it('sitemap + robots régénérés : 9 URL, lastmod = DATE_MAJ courant', () => {
    const sitemap = readFileSync(join(RACINE_APP, 'public', 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain(`<lastmod>${DATE_MAJ}</lastmod>`);
    for (const loc of [
      `${SITE_URL}/`,
      `${SITE_URL}/${PAGE_COMPARATEUR.chemin}`,
      `${SITE_URL}/${PAGE_BAREME_2026.chemin}`,
      `${SITE_URL}/${PAGE_BAREME_2027.chemin}`,
      `${SITE_URL}/${PAGE_SMIG.chemin}`,
      `${SITE_URL}/${PAGE_HEURES_SUPP.chemin}`,
      `${SITE_URL}/${PAGE_GUIDES.chemin}`,
      `${SITE_URL}/${PAGE_8000.chemin}`,
      `${SITE_URL}/${PAGE_10000.chemin}`,
    ]) {
      expect(sitemap).toContain(`<loc>${loc}</loc>`);
    }
    const robots = readFileSync(join(RACINE_APP, 'public', 'robots.txt'), 'utf8');
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });

  it('footer F6 : date de vérification datée + maillage outils/textes', () => {
    expect(FOOT_8000.dateVerification).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
    expect(FOOT_8000.textes.label).toBe('CGI/DGI');
    expect(FOOT_8000.maillage.some((l) => l.href === '/salaire-net-2027')).toBe(true);
    expect(FOOT_8000.maillage.some((l) => l.href === '/')).toBe(true);
  });

  it('libellés du bulletin verbatim du moteur (LIGNES_BULLETIN via lignesPaie)', () => {
    const r = calcMensuel({
      brutBase: 8000,
      dateEmbauche: '',
      panier: 500,
      transport: 500,
      amoOui: true,
      tauxCimr: 0,
      nbCharges: 0,
    });
    const labels = lignesPaie(r, { tauxCimr: 0, amoOui: true, nbCharges: 0 }).map(
      (l) => l.label,
    );
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    // Lignes à libellé moteur EXACT (source unique calcul.ts, LIGNES_BULLETIN).
    for (const verbatim of ['Total gains (SBI + panier + transport)', 'Net à payer']) {
      expect(labels, `moteur doit connaître « ${verbatim} »`).toContain(verbatim);
      expect(html, `page doit afficher verbatim « ${verbatim} »`).toContain(verbatim);
    }
    // IR : libellé moteur « IR net » + token de tranche du stub stampé.
    expect(html).toContain('IR net (tranche T3)');
    // Lexique : FP = déduction fiscale, jamais une retenue.
    expect(html).toContain('déduction fiscale');
    expect(html).not.toContain('retenue fiscale');
  });
});

describe('F6 10000 — page « Bulletin renforcé » (ticket 10, build 2/7)', () => {
  const PAGE = 'salaire-net-10000.html';

  it('chemin public sans extension, titre mot-clé ≤ 59 car, OG image dédiée', () => {
    expect(PAGE_10000.chemin).toBe('salaire-net-10000');
    expect(PAGE_10000.fichier).toBe(PAGE);
    expect(PAGE_10000.titre).toContain('Salaire net 10 000 MAD');
    expect(PAGE_10000.titre).toContain('Maroc');
    expect(PAGE_10000.titre.length).toBeLessThanOrEqual(59);
    expect(PAGE_10000.description.length).toBeGreaterThanOrEqual(50);
    expect(PAGE_10000.ogImage).toBe('og-salaire-net-10000-1200x630.png');
    expect(
      new Set([
        PAGE_HOME.ogImage,
        PAGE_COMPARATEUR.ogImage,
        PAGE_8000.ogImage,
        PAGE_10000.ogImage,
        PAGE_BAREME_2026.ogImage,
        PAGE_SMIG.ogImage,
        PAGE_HEURES_SUPP.ogImage,
        PAGE_GUIDES.ogImage,
      ]).size,
    ).toBe(8);
    expect(PAGE_10000.nomApp).toContain('10 000');
  });

  it('FAQ F6 : 3 Q/R substantielles (double source body + JSON-LD)', () => {
    expect(FAQ_10000).toBe(PAGE_10000.faq); // même tableau : body et graphe ne peuvent diverger
    expect(PAGE_10000.faq.length).toBeGreaterThanOrEqual(3);
    for (const { q, a } of PAGE_10000.faq) {
      expect(q.length).toBeGreaterThan(10);
      expect(a.length).toBeGreaterThan(80); // anti one-liner (même plancher que les autres pages)
    }
  });

  it('particularité ticket 10 : équation inversée portée par le wording (brut > net)', () => {
    const tout = FAQ_10000.map(({ a }) => a).join(' ');
    // « 10 126,92 » = brut dérivé moteur (fanion anti-drift) ; « dépasse » =
    // clé de lecture de cette page, opposée au wording de la page 8000.
    expect(tout).toContain('10 126,92');
    expect(tout).toContain('dépasse');
  });

  it('lexique (CONTEXT.md) : « brut de base » partout, jamais « palier »', () => {
    const tout = [
      PAGE_10000.titre,
      PAGE_10000.description,
      PAGE_10000.ogDescription,
      ...FAQ_10000.map(({ q, a }) => `${q} ${a}`),
    ].join(' ');
    expect(tout).toContain('brut de base');
    expect(tout).not.toMatch(/palier/i);
  });

  it('régions CHIFFRES constituées : 3 count-up data-n, 4 régions présentes, annuel BRUT', () => {
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    for (const reg of ['TUILES', 'BULLETIN', 'BANDEAU-2027', 'VERIF']) {
      expect(html).toContain(`CHIFFRES:${reg}:START`);
    }
    expect(html.match(/data-n="/g)).toHaveLength(3);
    expect(html).toContain('>Net à payer</td>');
    // data-n annuel = valeur BRUTE du moteur (ticket 10) : le count-up e2e
    // compare fmt(Number(data-n)) à l'affichage — Math.round le casserait.
    expect(html).toContain('data-n="119999.88"');
  });

  it('maillage entrant (ADR §4) : home + comparateur + guide sœur 8000, retour outils', () => {
    expect(LIEN_SNE10000.href).toBe(`/${PAGE_10000.chemin}`);
    expect(LIEN_SNE10000.label).toContain('10 000');
    const home = readFileSync(join(RACINE_APP, 'index.html'), 'utf8');
    const comp = readFileSync(join(RACINE_APP, 'salaire-net-2027.html'), 'utf8');
    const soeur = readFileSync(join(RACINE_APP, 'salaire-net-8000.html'), 'utf8');
    expect(home).toContain(`href="${LIEN_SNE10000.href}"`);
    expect(comp).toContain(`href="${LIEN_SNE10000.href}"`);
    expect(soeur).toContain(`href="${LIEN_SNE10000.href}"`); // guide sœur (symétrie)
    // Sortants : bandeau PLF 2027 + retour simulateur + lien vers la page sœur.
    const page = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    expect(page).toContain('href="/salaire-net-2027"');
    expect(page).toContain('href="/"');
    expect(page).toContain('href="/salaire-net-8000"');
  });

  it('sitemap + robots régénérés : 9 URL, lastmod = DATE_MAJ courant', () => {
    const sitemap = readFileSync(join(RACINE_APP, 'public', 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain(`<lastmod>${DATE_MAJ}</lastmod>`);
    for (const loc of [
      `${SITE_URL}/`,
      `${SITE_URL}/${PAGE_COMPARATEUR.chemin}`,
      `${SITE_URL}/${PAGE_BAREME_2026.chemin}`,
      `${SITE_URL}/${PAGE_BAREME_2027.chemin}`,
      `${SITE_URL}/${PAGE_SMIG.chemin}`,
      `${SITE_URL}/${PAGE_HEURES_SUPP.chemin}`,
      `${SITE_URL}/${PAGE_GUIDES.chemin}`,
      `${SITE_URL}/${PAGE_8000.chemin}`,
      `${SITE_URL}/${PAGE_10000.chemin}`,
    ]) {
      expect(sitemap).toContain(`<loc>${loc}</loc>`);
    }
    const robots = readFileSync(join(RACINE_APP, 'public', 'robots.txt'), 'utf8');
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });

  it('footer F6 : date de vérification datée + maillage outils/textes', () => {
    expect(FOOT_10000.dateVerification).toBe('08/11/2026'); // jour de grillage des oracles (ticket 10)
    expect(FOOT_10000.textes.label).toBe('CGI/DGI');
    expect(FOOT_10000.maillage.some((l) => l.href === '/salaire-net-2027')).toBe(true);
    expect(FOOT_10000.maillage.some((l) => l.href === '/')).toBe(true);
  });

  it('libellés du bulletin verbatim du moteur (LIGNES_BULLETIN via lignesPaie)', () => {
    const r = calcMensuel({
      brutBase: 10126.92,
      dateEmbauche: '',
      panier: 500,
      transport: 500,
      amoOui: true,
      tauxCimr: 0,
      nbCharges: 0,
    });
    const labels = lignesPaie(r, { tauxCimr: 0, amoOui: true, nbCharges: 0 }).map(
      (l) => l.label,
    );
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    // Lignes à libellé moteur EXACT (source unique calcul.ts, LIGNES_BULLETIN).
    for (const verbatim of ['Total gains (SBI + panier + transport)', 'Net à payer']) {
      expect(labels, `moteur doit connaître « ${verbatim} »`).toContain(verbatim);
      expect(html, `page doit afficher verbatim « ${verbatim} »`).toContain(verbatim);
    }
    // IR : libellé moteur « IR net » + token de tranche du stub stampé (T4 ici).
    expect(html).toContain('IR net (tranche T4)');
    // Lexique : FP = déduction fiscale, jamais une retenue.
    expect(html).toContain('déduction fiscale');
    expect(html).not.toContain('retenue fiscale');
  });
});

describe('F2 2026 — page « Barème IR 2026 » (ticket 12, build 3/7)', () => {
  const PAGE = 'bareme-ir-2026.html';

  it('chemin public sans extension, titre mot-clé ≤ 59 car, OG image dédiée', () => {
    expect(PAGE_BAREME_2026.chemin).toBe('bareme-ir-2026');
    expect(PAGE_BAREME_2026.fichier).toBe(PAGE);
    expect(PAGE_BAREME_2026.titre).toContain('Barème IR 2026');
    expect(PAGE_BAREME_2026.titre).toContain('Maroc');
    expect(PAGE_BAREME_2026.titre.length).toBeLessThanOrEqual(59);
    expect(PAGE_BAREME_2026.description.length).toBeGreaterThanOrEqual(50);
    expect(PAGE_BAREME_2026.ogImage).toBe('og-bareme-ir-2026-1200x630.png');
    expect(
      new Set([
        PAGE_HOME.ogImage,
        PAGE_COMPARATEUR.ogImage,
        PAGE_8000.ogImage,
        PAGE_10000.ogImage,
        PAGE_BAREME_2026.ogImage,
        PAGE_SMIG.ogImage,
        PAGE_HEURES_SUPP.ogImage,
        PAGE_GUIDES.ogImage,
      ]).size,
    ).toBe(8);
    expect(PAGE_BAREME_2026.nomApp).toContain('Barème IR 2026');
  });

  it('FAQ F2 : 5 Q/R substantielles (double source body + JSON-LD)', () => {
    expect(FAQ_BAREME_2026).toBe(PAGE_BAREME_2026.faq); // même tableau : body et graphe ne peuvent diverger
    expect(PAGE_BAREME_2026.faq.length).toBeGreaterThanOrEqual(5);
    for (const { q, a } of PAGE_BAREME_2026.faq) {
      expect(q.length).toBeGreaterThan(10);
      expect(a.length).toBeGreaterThan(80); // anti one-liner (même plancher que les autres pages)
    }
  });

  it('lexique (CONTEXT.md) : « brut de base » + T1–T6 dans la page, jamais « palier »', () => {
    const tout = [
      PAGE_BAREME_2026.titre,
      PAGE_BAREME_2026.description,
      PAGE_BAREME_2026.ogDescription,
      ...FAQ_BAREME_2026.map(({ q, a }) => `${q} ${a}`),
    ].join(' ');
    expect(tout).toContain('brut de base');
    expect(tout).not.toMatch(/palier/i);
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    expect(html).toMatch(/>T1</);
    expect(html).toMatch(/>T6</);
    expect(html).not.toMatch(/palier/i);
  });

  it('régions CHIFFRES constituées : 6 régions stampées, page sans JS (aucun data-n)', () => {
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    for (const reg of ['MENSUEL', 'ANNUEL', 'FP', 'METHODE', 'EXEMPLES', 'BANDEAU-2027']) {
      expect(html).toContain(`CHIFFRES:${reg}:START`);
    }
    expect(html.match(/data-n="/g)).toBeNull(); // page éditoriale : zéro count-up
  });

  it('oracles moteur présents dans le HTML stampé (anti-drift au centime)', () => {
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    // Chaîne 10 000 du ticket 12 (02/12/2026) + écart PLF 2027.
    for (const token of ['7 005,20', '601,56', '9 903,64', '442,71']) {
      expect(html).toContain(token);
    }
    expect(html).toContain('déduction fiscale');
    expect(html).not.toContain('retenue fiscale');
  });

  it('maillage entrant (ADR §4) : home + comparateur + guides 8000/10000, retour outils', () => {
    expect(LIEN_BAREME_2026.href).toBe(`/${PAGE_BAREME_2026.chemin}`);
    expect(LIEN_BAREME_2026.label).toContain('Barème IR 2026');
    for (const [nom, fichier] of [
      ['home', 'index.html'],
      ['comparateur', 'salaire-net-2027.html'],
      ['guide 8000', 'salaire-net-8000.html'],
      ['guide 10000', 'salaire-net-10000.html'],
    ] as const) {
      const html = readFileSync(join(RACINE_APP, fichier), 'utf8');
      expect(html, `${nom} doit lier ${LIEN_BAREME_2026.href}`).toContain(
        `href="${LIEN_BAREME_2026.href}"`,
      );
    }
    // Sortants : simulateur + comparateur 2027 (bandeaux + footer stampé).
    const page = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    expect(page).toContain('href="/"');
    expect(page).toContain('href="/salaire-net-2027"');
  });

  it('sitemap + robots régénérés : 9 URL exactement, lastmod = DATE_MAJ courant', () => {
    const sitemap = readFileSync(join(RACINE_APP, 'public', 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain(`<lastmod>${DATE_MAJ}</lastmod>`);
    expect(sitemap.match(/<loc>/g)).toHaveLength(9);
    for (const loc of [
      `${SITE_URL}/`,
      `${SITE_URL}/${PAGE_COMPARATEUR.chemin}`,
      `${SITE_URL}/${PAGE_BAREME_2026.chemin}`,
      `${SITE_URL}/${PAGE_BAREME_2027.chemin}`,
      `${SITE_URL}/${PAGE_SMIG.chemin}`,
      `${SITE_URL}/${PAGE_HEURES_SUPP.chemin}`,
      `${SITE_URL}/${PAGE_GUIDES.chemin}`,
      `${SITE_URL}/${PAGE_8000.chemin}`,
      `${SITE_URL}/${PAGE_10000.chemin}`,
    ]) {
      expect(sitemap).toContain(`<loc>${loc}</loc>`);
    }
    const robots = readFileSync(join(RACINE_APP, 'public', 'robots.txt'), 'utf8');
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });

  it('footer F2 : date de vérification datée + maillage outils/textes', () => {
    expect(FOOT_BAREME_2026.dateVerification).toBe('02/12/2026');
    expect(FOOT_BAREME_2026.textes.label).toBe('CGI/DGI');
    expect(FOOT_BAREME_2026.maillage.some((l) => l.href === '/salaire-net-2027')).toBe(true);
    expect(FOOT_BAREME_2026.maillage.some((l) => l.href === '/')).toBe(true);
  });
});

describe('F2 2027 — page « Barème IR 2027 » (ticket 13, build 4/7)', () => {
  const PAGE = 'bareme-ir-2027.html';

  it('chemin public sans extension, titre mot-clé ≤ 59 car, OG image dédiée', () => {
    expect(PAGE_BAREME_2027.chemin).toBe('bareme-ir-2027');
    expect(PAGE_BAREME_2027.fichier).toBe(PAGE);
    expect(PAGE_BAREME_2027.titre).toContain('Barème IR 2027');
    expect(PAGE_BAREME_2027.titre).toContain('Maroc');
    expect(PAGE_BAREME_2027.titre.length).toBeLessThanOrEqual(59);
    expect(PAGE_BAREME_2027.description.length).toBeGreaterThanOrEqual(50);
    expect(PAGE_BAREME_2027.ogImage).toBe('og-bareme-ir-2027-1200x630.png');
    expect(
      new Set([
        PAGE_HOME.ogImage,
        PAGE_COMPARATEUR.ogImage,
        PAGE_8000.ogImage,
        PAGE_10000.ogImage,
        PAGE_BAREME_2026.ogImage,
        PAGE_BAREME_2027.ogImage,
        PAGE_SMIG.ogImage,
        PAGE_HEURES_SUPP.ogImage,
        PAGE_GUIDES.ogImage,
      ]).size,
    ).toBe(9);
    expect(PAGE_BAREME_2027.nomApp).toContain('Barème IR 2027');
  });

  it('statut projet verrouillé : registre 2027 + bandeau daté (PLF non voté)', () => {
    expect(BAREMES[2027].statut).toBe('projet');
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    expect(html).toContain(BANDEAU_PROJET.titre);
    expect(html).toContain(dateFr(DATE_MAJ));
    expect(html).toContain('Bulletin officiel');
  });

  it('FAQ F2 2027 : 5 Q/R substantielles (double source body + JSON-LD)', () => {
    expect(FAQ_BAREME_2027).toBe(PAGE_BAREME_2027.faq); // même tableau : body et graphe ne peuvent diverger
    expect(PAGE_BAREME_2027.faq.length).toBeGreaterThanOrEqual(5);
    for (const { q, a } of PAGE_BAREME_2027.faq) {
      expect(q.length).toBeGreaterThan(10);
      expect(a.length).toBeGreaterThan(80); // anti one-liner (même plancher que les autres pages)
    }
  });

  it('lexique (CONTEXT.md) : « brut de base » + T1–T5, jamais « palier » ni « retenue fiscale »', () => {
    const tout = [
      PAGE_BAREME_2027.titre,
      PAGE_BAREME_2027.description,
      PAGE_BAREME_2027.ogDescription,
      ...FAQ_BAREME_2027.map(({ q, a }) => `${q} ${a}`),
    ].join(' ');
    expect(tout).toContain('brut de base');
    expect(tout).not.toMatch(/palier/i);
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    expect(html).toMatch(/>T1</);
    expect(html).toMatch(/>T5</);
    expect(html).not.toMatch(/>T6</); // 2027 = 5 tranches, la tranche 30 % a disparu
    expect(html).not.toMatch(/palier/i);
    expect(html).toContain('déduction fiscale');
    expect(html).not.toContain('retenue fiscale');
  });

  it('régions CHIFFRES constituées : 7 régions stampées, page sans JS (aucun data-n)', () => {
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    for (const reg of [
      'MENSUEL',
      'ANNUEL',
      'CHANGEMENTS',
      'METHODE',
      'FP',
      'EXEMPLES',
      'BANDEAU-COMPARATEUR',
    ]) {
      expect(html).toContain(`CHIFFRES:${reg}:START`);
    }
    expect(html.match(/data-n="/g)).toBeNull(); // page éditoriale : zéro count-up
  });

  it('oracles moteur présents dans le HTML stampé (anti-drift au centime)', () => {
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    // Chaîne 10 000 du build 4/7 (02/12/2026) + taux FP et plafond.
    for (const token of ['6 588,53', '158,85', '10 346,35', '442,71', '2 916,67', '45 %']) {
      expect(html).toContain(token);
    }
    // 5 tranches : la borne « et plus » est 180 001, la tranche 30 % n'existe plus.
    expect(html.replace(/\u202f/g, ' ')).toContain('180 001,00 et plus');
    expect(html).toContain('supprimée');
  });

  it('maillage entrant (ADR §4) : home + comparateur + barème 2026 + guides 8000/10000', () => {
    expect(LIEN_BAREME_2027.href).toBe(`/${PAGE_BAREME_2027.chemin}`);
    expect(LIEN_BAREME_2027.label).toContain('Barème IR 2027');
    for (const [nom, fichier] of [
      ['home', 'index.html'],
      ['comparateur', 'salaire-net-2027.html'],
      ['barème 2026', 'bareme-ir-2026.html'],
      ['guide 8000', 'salaire-net-8000.html'],
      ['guide 10000', 'salaire-net-10000.html'],
    ] as const) {
      const html = readFileSync(join(RACINE_APP, fichier), 'utf8');
      expect(html, `${nom} doit lier ${LIEN_BAREME_2027.href}`).toContain(
        `href="${LIEN_BAREME_2027.href}"`,
      );
    }
    // Sortants : simulateur, comparateur, barème 2026 (en vigueur) et guides.
    const page = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    for (const href of ['/', '/salaire-net-2027', '/bareme-ir-2026', '/salaire-net-8000', '/salaire-net-10000']) {
      expect(page).toContain(`href="${href}"`);
    }
  });

  it('sitemap : 9 URL, barème 2027 en priority 0.8 après le barème 2026', () => {
    const sitemap = readFileSync(join(RACINE_APP, 'public', 'sitemap.xml'), 'utf8');
    expect(sitemap.match(/<loc>/g)).toHaveLength(9);
    const bloc2027 = new RegExp(
      `<loc>${SITE_URL.replace(/\./g, '\\.')}/${PAGE_BAREME_2027.chemin}</loc>\\s*` +
        `<lastmod>${DATE_MAJ}</lastmod>\\s*<changefreq>monthly</changefreq>\\s*<priority>0.8</priority>`,
    );
    expect(sitemap).toMatch(bloc2027);
  });

  it('footer F2 2027 : date de vérification datée + maillage outils/textes', () => {
    expect(FOOT_BAREME_2027.dateVerification).toBe('02/12/2026');
    expect(FOOT_BAREME_2027.textes.label).toBe('CGI/DGI');
    expect(FOOT_BAREME_2027.maillage.some((l) => l.href === '/salaire-net-2027')).toBe(true);
    expect(FOOT_BAREME_2027.maillage.some((l) => l.href === '/')).toBe(true);
    expect(FOOT_BAREME_2027.maillage.some((l) => l.href === '/bareme-ir-2026')).toBe(true);
  });
});

describe('F3 SMIG — page « SMIG Maroc » (ticket 14, build 5/7)', () => {
  const PAGE = 'smig-maroc.html';

  it('chemin evergreen sans millésime, titre mot-clé ≤ 59 car, OG image dédiée', () => {
    expect(PAGE_SMIG.chemin).toBe('smig-maroc'); // URL evergreen : h1/montants mis à jour, pas de page par millésime
    expect(PAGE_SMIG.fichier).toBe(PAGE);
    expect(PAGE_SMIG.titre).toContain('SMIG Maroc');
    expect(PAGE_SMIG.titre).toContain(String(ANNEE));
    expect(PAGE_SMIG.titre.length).toBeLessThanOrEqual(59);
    expect(PAGE_SMIG.description.length).toBeGreaterThanOrEqual(50);
    expect(PAGE_SMIG.ogImage).toBe('og-smig-maroc-1200x630.png');
    expect(PAGE_SMIG.nomApp).toContain('SMIG');
  });

  it('FAQ F3 : 5 Q/R substantielles (double source body + JSON-LD)', () => {
    expect(FAQ_SMIG).toBe(PAGE_SMIG.faq); // même tableau : body et graphe ne peuvent diverger
    expect(PAGE_SMIG.faq.length).toBeGreaterThanOrEqual(5);
    for (const { q, a } of PAGE_SMIG.faq) {
      expect(q.length).toBeGreaterThan(10);
      expect(a.length).toBeGreaterThan(80); // anti one-liner (même plancher que les autres pages)
    }
  });

  it('lexique (CONTEXT.md) : « brut de base », « déduction fiscale », jamais « palier »', () => {
    const tout = [
      PAGE_SMIG.titre,
      PAGE_SMIG.description,
      PAGE_SMIG.ogDescription,
      ...FAQ_SMIG.map(({ q, a }) => `${q} ${a}`),
    ].join(' ');
    expect(tout).toContain('brut de base');
    expect(tout).not.toMatch(/palier/i);
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    expect(html).toContain('déduction fiscale');
    expect(html).not.toContain('retenue fiscale');
    expect(html).toContain('SMAG');
  });

  it('régions CHIFFRES constituées : 10 régions stampées, page sans JS (aucun data-n)', () => {
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    for (const reg of [
      'H1',
      'STAMP',
      'H2-MONTANT',
      'SMIG',
      'H2-HISTORIQUE',
      'HISTORIQUE',
      'BULLETIN',
      'SMAG',
      'IR2027',
      'BANDEAU',
    ]) {
      expect(html).toContain(`CHIFFRES:${reg}:START`);
    }
    expect(html.match(/data-n="/g)).toBeNull(); // page éditoriale : zéro count-up
  });

  it('oracles moteur présents dans le HTML stampé (anti-drift au centime)', () => {
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8')
      .replace(/\u202f/g, ' ')
      .replace(/\u00a0/g, ' ');
    // Chaîne SMIG du build 5/7 (02/12/2026) : moteur + constantes légales.
    for (const token of [
      '17,92',
      '3 422,72',
      '1 197,95',
      '1 994,08',
      '4 192,03',
      '3 192,03',
      '156,62',
      '4,80',
      '97,44',
      '1 651,81',
      '45 %',
    ]) {
      expect(html, `la page doit afficher ${token}`).toContain(token);
    }
    expect(SMIG_MENSUEL).toBe(3422.72); // constante du registre, pas une valeur de page
    expect(BAREMES[2026].statut).toBe('en-vigueur');
  });

  it('maillage entrant (ADR §4) : home + comparateur + barèmes + guides, retour outils', () => {
    expect(LIEN_SMIG.href).toBe(`/${PAGE_SMIG.chemin}`);
    expect(LIEN_SMIG.label).toContain('SMIG');
    for (const [nom, fichier] of [
      ['home', 'index.html'],
      ['comparateur', 'salaire-net-2027.html'],
      ['barème 2026', 'bareme-ir-2026.html'],
      ['barème 2027', 'bareme-ir-2027.html'],
      ['guide 8000', 'salaire-net-8000.html'],
      ['guide 10000', 'salaire-net-10000.html'],
    ] as const) {
      const html = readFileSync(join(RACINE_APP, fichier), 'utf8');
      expect(html, `${nom} doit lier ${LIEN_SMIG.href}`).toContain(
        `href="${LIEN_SMIG.href}"`,
      );
    }
    // Sortants : simulateur, comparateur, barèmes 2026/2027 (footer stampé).
    const page = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    for (const href of ['/', '/salaire-net-2027', '/bareme-ir-2026', '/bareme-ir-2027']) {
      expect(page).toContain(`href="${href}"`);
    }
  });

  it('sitemap : 9 URL, SMIG en priority 0.7 après le barème 2027', () => {
    const sitemap = readFileSync(join(RACINE_APP, 'public', 'sitemap.xml'), 'utf8');
    expect(sitemap.match(/<loc>/g)).toHaveLength(9);
    expect(sitemap.indexOf(`/${PAGE_BAREME_2027.chemin}</loc>`)).toBeLessThan(
      sitemap.indexOf(`/${PAGE_SMIG.chemin}</loc>`),
    );
    const bloc = new RegExp(
      `<loc>${SITE_URL.replace(/\./g, '\\.')}/${PAGE_SMIG.chemin}</loc>\\s*` +
        `<lastmod>${DATE_MAJ}</lastmod>\\s*<changefreq>monthly</changefreq>\\s*<priority>0.7</priority>`,
    );
    expect(sitemap).toMatch(bloc);
  });

  it('footer F3 : date de vérification datée + maillage outils/textes', () => {
    expect(FOOT_SMIG.dateVerification).toBe('02/12/2026');
    expect(FOOT_SMIG.textes.label).toBe('CGI/DGI');
    expect(FOOT_SMIG.maillage.some((l) => l.href === '/salaire-net-2027')).toBe(true);
    expect(FOOT_SMIG.maillage.some((l) => l.href === '/')).toBe(true);
    expect(FOOT_SMIG.maillage.some((l) => l.href === '/bareme-ir-2026')).toBe(true);
    expect(FOOT_SMIG.maillage.some((l) => l.href === '/bareme-ir-2027')).toBe(true);
  });
});

describe('F4 HS — page « Heures supplémentaires » (build 6/7)', () => {
  const PAGE = 'heures-supplementaires.html';

  it('chemin public sans extension, titre mot-clé ≤ 59 car, OG image dédiée', () => {
    expect(PAGE_HEURES_SUPP.chemin).toBe('heures-supplementaires');
    expect(PAGE_HEURES_SUPP.fichier).toBe(PAGE);
    expect(PAGE_HEURES_SUPP.titre).toContain('Heures supplémentaires');
    expect(PAGE_HEURES_SUPP.titre).toContain('Maroc');
    expect(PAGE_HEURES_SUPP.titre.length).toBeLessThanOrEqual(59);
    expect(PAGE_HEURES_SUPP.description.length).toBeGreaterThanOrEqual(50);
    expect(PAGE_HEURES_SUPP.ogImage).toBe('og-heures-supplementaires-1200x630.png');
    expect(
      new Set([
        PAGE_HOME.ogImage,
        PAGE_COMPARATEUR.ogImage,
        PAGE_8000.ogImage,
        PAGE_10000.ogImage,
        PAGE_BAREME_2026.ogImage,
        PAGE_BAREME_2027.ogImage,
        PAGE_SMIG.ogImage,
        PAGE_HEURES_SUPP.ogImage,
        PAGE_GUIDES.ogImage,
      ]).size,
    ).toBe(9);
    expect(PAGE_HEURES_SUPP.nomApp).toContain('Heures supplémentaires');
  });

  it('FAQ F4 : 5 Q/R substantielles (double source body + JSON-LD)', () => {
    expect(FAQ_HEURES_SUPP).toBe(PAGE_HEURES_SUPP.faq); // même tableau : body et graphe ne peuvent diverger
    expect(PAGE_HEURES_SUPP.faq.length).toBeGreaterThanOrEqual(5);
    for (const { q, a } of PAGE_HEURES_SUPP.faq) {
      expect(q.length).toBeGreaterThan(10);
      expect(a.length).toBeGreaterThan(80); // anti one-liner (même plancher que les autres pages)
    }
  });

  it('lexique (CONTEXT.md) : « brut de base », « déduction fiscale », jamais « palier »', () => {
    const tout = [
      PAGE_HEURES_SUPP.titre,
      PAGE_HEURES_SUPP.description,
      PAGE_HEURES_SUPP.ogDescription,
      ...FAQ_HEURES_SUPP.map(({ q, a }) => `${q} ${a}`),
    ].join(' ');
    expect(tout).toContain('brut de base');
    expect(tout).not.toMatch(/palier/i);
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    expect(html).toContain('déduction fiscale');
    expect(html).not.toContain('retenue fiscale');
    expect(html).toMatch(/article 201|art\. 201/);
  });

  it('régions CHIFFRES constituées : 9 régions stampées, outil sans count-up', () => {
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    for (const reg of [
      'H1',
      'STAMP',
      'H2-TAUX',
      'TAUX',
      'H2-EXEMPLE',
      'EXEMPLE',
      'BULLETIN',
      'IR2027',
      'BANDEAU',
    ]) {
      expect(html).toContain(`CHIFFRES:${reg}:START`);
    }
    expect(html.match(/data-n="/g)).toBeNull(); // outil vivant : rendu direct, pas de count-up
    // Les deux corps de table sont remplis au chargement par heuresSuppPage.ts.
    expect(html).toContain('id="lignes-hs"');
    expect(html).toContain('id="lignes-bulletin"');
    expect(html).toContain('src="/src/heuresSuppPage.ts"');
  });

  it('oracles moteur présents dans le HTML stampé (anti-drift au centime)', () => {
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8')
      .replace(/\u202f/g, ' ')
      .replace(/\u00a0/g, ' ');
    // Chaîne HS du build 6/7 (03/12/2026) : moteur + art. 201.
    for (const token of [
      '52,36',
      '65,45',
      '78,54',
      '104,72',
      '654,50',
      '9 903,64',
      '10 400,53',
      '496,89',
      '795,01',
      '10 865,93',
      '519,58',
      '22,40',
      '208,90',
    ]) {
      expect(html, `la page doit afficher ${token}`).toContain(token);
    }
  });

  it('maillage entrant (ADR §4) : home + comparateur + barèmes + SMIG + guides', () => {
    expect(LIEN_HEURES_SUPP.href).toBe(`/${PAGE_HEURES_SUPP.chemin}`);
    expect(LIEN_HEURES_SUPP.label).toContain('Heures supplémentaires');
    for (const [nom, fichier] of [
      ['home', 'index.html'],
      ['comparateur', 'salaire-net-2027.html'],
      ['barème 2026', 'bareme-ir-2026.html'],
      ['barème 2027', 'bareme-ir-2027.html'],
      ['SMIG', 'smig-maroc.html'],
      ['guide 8000', 'salaire-net-8000.html'],
      ['guide 10000', 'salaire-net-10000.html'],
    ] as const) {
      const html = readFileSync(join(RACINE_APP, fichier), 'utf8');
      expect(html, `${nom} doit lier ${LIEN_HEURES_SUPP.href}`).toContain(
        `href="${LIEN_HEURES_SUPP.href}"`,
      );
    }
    // Sortants : simulateur, comparateur, barème 2026 et SMIG (footer stampé).
    const page = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    for (const href of ['/', '/salaire-net-2027', '/bareme-ir-2026', '/smig-maroc']) {
      expect(page).toContain(`href="${href}"`);
    }
  });

  it('sitemap : 9 URL, HS en priority 0.7 après le SMIG', () => {
    const sitemap = readFileSync(join(RACINE_APP, 'public', 'sitemap.xml'), 'utf8');
    expect(sitemap.match(/<loc>/g)).toHaveLength(9);
    expect(sitemap.indexOf(`/${PAGE_SMIG.chemin}</loc>`)).toBeLessThan(
      sitemap.indexOf(`/${PAGE_HEURES_SUPP.chemin}</loc>`),
    );
    const bloc = new RegExp(
      `<loc>${SITE_URL.replace(/\./g, '\\.')}/${PAGE_HEURES_SUPP.chemin}</loc>\\s*` +
        `<lastmod>${DATE_MAJ}</lastmod>\\s*<changefreq>monthly</changefreq>\\s*<priority>0.7</priority>`,
    );
    expect(sitemap).toMatch(bloc);
  });

  it('footer F4 : date de vérification datée + maillage outils/textes', () => {
    expect(FOOT_HEURES_SUPP.dateVerification).toBe('03/12/2026');
    expect(FOOT_HEURES_SUPP.textes.label).toBe('CGI/DGI');
    expect(FOOT_HEURES_SUPP.textes.refs).toContain('Code du travail');
    expect(FOOT_HEURES_SUPP.maillage.some((l) => l.href === '/salaire-net-2027')).toBe(true);
    expect(FOOT_HEURES_SUPP.maillage.some((l) => l.href === '/')).toBe(true);
    expect(FOOT_HEURES_SUPP.maillage.some((l) => l.href === '/bareme-ir-2026')).toBe(true);
    expect(FOOT_HEURES_SUPP.maillage.some((l) => l.href === '/smig-maroc')).toBe(true);
  });
});

describe('Hub /guides — page finale de la vague (build 7/7)', () => {
  const PAGE = 'guides.html';

  it('chemin public, titre ≤ 59 car, OG dédiée et unique parmi les 9 pages', () => {
    expect(PAGE_GUIDES.chemin).toBe('guides');
    expect(PAGE_GUIDES.fichier).toBe(PAGE);
    expect(PAGE_GUIDES.titre).toContain('Guides');
    expect(PAGE_GUIDES.titre).toContain('Maroc');
    expect(PAGE_GUIDES.titre.length).toBeLessThanOrEqual(59);
    expect(PAGE_GUIDES.description.length).toBeGreaterThanOrEqual(50);
    expect(PAGE_GUIDES.ogImage).toBe('og-guides-1200x630.png');
    expect(
      new Set([
        PAGE_HOME.ogImage,
        PAGE_COMPARATEUR.ogImage,
        PAGE_8000.ogImage,
        PAGE_10000.ogImage,
        PAGE_BAREME_2026.ogImage,
        PAGE_BAREME_2027.ogImage,
        PAGE_SMIG.ogImage,
        PAGE_HEURES_SUPP.ogImage,
        PAGE_GUIDES.ogImage,
      ]).size,
    ).toBe(9);
    expect(PAGE_GUIDES.nomApp).toContain('Guides');
  });

  it('FAQ hub : 5 Q/R substantielles (double source body + JSON-LD)', () => {
    expect(FAQ_GUIDES).toBe(PAGE_GUIDES.faq);
    expect(PAGE_GUIDES.faq.length).toBeGreaterThanOrEqual(5);
    for (const { q, a } of PAGE_GUIDES.faq) {
      expect(q.length).toBeGreaterThan(10);
      expect(a.length).toBeGreaterThan(80);
    }
  });

  it('lexique (CONTEXT.md) : brut de base, déduction fiscale, jamais palier', () => {
    const tout = [
      PAGE_GUIDES.titre,
      PAGE_GUIDES.description,
      PAGE_GUIDES.ogDescription,
      ...FAQ_GUIDES.map(({ q, a }) => `${q} ${a}`),
    ].join(' ');
    expect(tout).toContain('brut de base');
    expect(tout).not.toMatch(/palier/i);
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    expect(html).toContain('déduction fiscale');
    expect(html).not.toContain('retenue fiscale');
    expect(html).toContain('article 201');
  });

  it('régions CHIFFRES : 5 régions, 8 lignes de hub, aucun count-up', () => {
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    for (const reg of ['H1', 'STAMP', 'HUB-OUTILS', 'HUB-GUIDES', 'BANDEAU']) {
      expect(html).toContain(`CHIFFRES:${reg}:START`);
    }
    expect(html.match(/class="guide-titre"/g)).toHaveLength(8);
    expect(html.match(/class="guide-chiffre"/g)).toHaveLength(8);
    expect(html.match(/data-n="/g)).toBeNull();
    expect(html).toContain('src="/src/guides.ts"');
  });

  it('les 8 liens du hub couvrent exactement les pages de la vague', () => {
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    const hrefs = [
      '/',
      `/${PAGE_COMPARATEUR.chemin}`,
      `/${PAGE_8000.chemin}`,
      `/${PAGE_10000.chemin}`,
      `/${PAGE_BAREME_2026.chemin}`,
      `/${PAGE_BAREME_2027.chemin}`,
      `/${PAGE_SMIG.chemin}`,
      `/${PAGE_HEURES_SUPP.chemin}`,
    ];
    for (const href of hrefs) {
      expect(html, `le hub doit lier ${href}`).toContain(`href="${href}"`);
    }
    expect(new Set(hrefs).size).toBe(8);
    // Le hub ne se liste pas lui-même : la pill « Guides » du sélecteur pointe
    // /guides, mais les deux listes générées (outils + guides) n'en contiennent
    // aucune ligne.
    const listes = html.slice(
      html.indexOf('CHIFFRES:HUB-OUTILS:START'),
      html.indexOf('CHIFFRES:HUB-GUIDES:END'),
    );
    expect(listes.length).toBeGreaterThan(0);
    expect(listes.match(/class="guide-titre"/g)).toHaveLength(8);
    expect(listes).not.toContain(`href="/${PAGE_GUIDES.chemin}"`);
  });

  it('oracles moteur présents dans le HTML stampé (anti-drift au centime)', () => {
    const html = readFileSync(join(RACINE_APP, PAGE), 'utf8')
      .replace(/\u202f/g, ' ')
      .replace(/\u00a0/g, ' ');
    for (const token of [
      '9 903,64',
      '7 671,06',
      '10 126,92',
      '601,56',
      '158,85',
      '442,71',
      '3 422,72',
      '4 192,03',
      '496,89',
      '10 346,35',
      '654,50',
    ]) {
      expect(html, `le hub doit afficher ${token}`).toContain(token);
    }
  });

  it('sitemap : 9 URL, hub en priority 0.6 après le SMIG et les HS', () => {
    const sitemap = readFileSync(join(RACINE_APP, 'public', 'sitemap.xml'), 'utf8');
    expect(sitemap.match(/<loc>/g)).toHaveLength(9);
    expect(sitemap.indexOf(`/${PAGE_HEURES_SUPP.chemin}</loc>`)).toBeLessThan(
      sitemap.indexOf(`/${PAGE_GUIDES.chemin}</loc>`),
    );
    const bloc = new RegExp(
      `<loc>${SITE_URL.replace(/\./g, '\\.')}/${PAGE_GUIDES.chemin}</loc>\\s*` +
        `<lastmod>${DATE_MAJ}</lastmod>\\s*<changefreq>monthly</changefreq>\\s*<priority>0.6</priority>`,
    );
    expect(sitemap).toMatch(bloc);
  });

  it('pill « Guides » sur les 9 pages, courante sur le hub uniquement', () => {
    expect(LIEN_GUIDES.href).toBe(`/${PAGE_GUIDES.chemin}`);
    expect(LIEN_GUIDES.label).toContain('guides');
    for (const fichier of [
      'index.html',
      'salaire-net-2027.html',
      'salaire-net-8000.html',
      'salaire-net-10000.html',
      'bareme-ir-2026.html',
      'bareme-ir-2027.html',
      'smig-maroc.html',
      'heures-supplementaires.html',
      'guides.html',
    ]) {
      const html = readFileSync(join(RACINE_APP, fichier), 'utf8');
      expect(html, `${fichier} doit porter la pill Guides`).toContain(
        `href="/${PAGE_GUIDES.chemin}"`,
      );
    }
    const hub = readFileSync(join(RACINE_APP, PAGE), 'utf8');
    expect(hub).toContain(`href="/${PAGE_GUIDES.chemin}" aria-current="page"`);
  });

  it('footer hub : date de vérification datée + maillage outils/textes', () => {
    expect(FOOT_GUIDES.dateVerification).toBe('03/12/2026');
    expect(FOOT_GUIDES.textes.label).toBe('CGI/DGI');
    expect(FOOT_GUIDES.textes.refs).toContain('Code du travail');
    for (const href of ['/', '/salaire-net-2027', '/bareme-ir-2026', '/smig-maroc', '/heures-supplementaires']) {
      expect(FOOT_GUIDES.maillage.some((l) => l.href === href)).toBe(true);
    }
  });
});

describe('style prod — accessibilité héritée (ticket 11)', () => {
  // WCAG 2.1 SC 1.4.3 — texte normal : AA = 4,5:1. Luminance relative exacte
  // (formule officielle), calculée en TS : pas de vérification à l'œil.
  const lireCss = (): string => readFileSync(join(RACINE_APP, 'src', 'style.css'), 'utf8');

  const canal = (hex: string, i: number): number => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const luminance = (hex: string): number => 0.2126 * canal(hex, 1) + 0.7152 * canal(hex, 3) + 0.0722 * canal(hex, 5);
  const contraste = (a: string, b: string): number => {
    const la = luminance(a);
    const lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  };

  it('token --muted : hex épinglé #5f6f6a + contraste ≥ 4,5:1 sur #ffffff ET #faf7f0', () => {
    const m = /--muted:\s*(#[0-9a-fA-F]{6})\s*;/.exec(lireCss());
    const hex = m ? m[1].toLowerCase() : '';
    expect(hex, 'token --muted doit exister en hex 6 chiffres').toBe('#5f6f6a');
    const surCarte = contraste(hex, '#ffffff');
    const surPapier = contraste(hex, '#faf7f0');
    expect(surCarte, `--muted sur carte blanche = ${surCarte.toFixed(4)}:1 (ex 4,49:1)`).toBeGreaterThanOrEqual(4.5);
    expect(surPapier, `--muted sur papier = ${surPapier.toFixed(4)}:1 (.foot)`).toBeGreaterThanOrEqual(4.5);
  });

  it('.note-fp : 13 px (ex 12 px — note lexique dense du gabarit)', () => {
    const ligne = lireCss().split('\n').find((l) => l.includes('.note-fp {')) ?? '';
    expect(ligne, 'règle .note-fp présente dans src/style.css').not.toBe('');
    expect(ligne).toContain('font-size: 13px');
  });

  it('.net-ecart small : 12,5 px (ex tiny-text 11,5 px, aligné .foot)', () => {
    const ligne = lireCss().split('\n').find((l) => l.includes('.net-ecart small {')) ?? '';
    expect(ligne, 'règle .net-ecart small présente dans src/style.css').not.toBe('');
    expect(ligne).toContain('font-size: 12.5px');
  });
});
