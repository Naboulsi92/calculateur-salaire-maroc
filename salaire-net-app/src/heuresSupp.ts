// Build 6/7 — logique pure du calculateur « heures supplémentaires → net ».
// Aucune dépendance DOM : la page (src/heuresSuppPage.ts) et le stamping build
// (scripts/chiffres-heures-supp.mjs) partagent EXACTEMENT ces fonctions.
//
// Règles : Code du travail marocain, art. 184 (44 h/semaine, 2 288 h/an),
// art. 201 (25 % jour / 50 % nuit ; 50 % et 100 % le jour du repos) et
// art. 202 (base = salaire et accessoires, hors allocations familiales,
// pourboires et remboursements de frais). Le diviseur 191 h/mois est l'usage
// de paie (2 288 / 12 = 190,67) ; le moteur de calcul n'est pas modifié.
import { calcMensuel, round2, type Resultat } from './calcul';

/** Base mensuelle de conversion horaire (44 h/semaine, 2 288 h/an). */
export const HEURES_MENSUELLES = 191;

export type IdCategorieHS = 'jour25' | 'nuit50' | 'reposJour50' | 'reposNuit100';

export interface CategorieHS {
  id: IdCategorieHS;
  label: string;
  plage: string;
  /** Majoration légale : 0,25 = +25 %. */
  majoration: number;
}

/** Les quatre cas de l'article 201 (activités non agricoles). */
export const CATEGORIES_HS: readonly CategorieHS[] = [
  {
    id: 'jour25',
    label: 'Jour ouvrable, de jour',
    plage: '6 h – 21 h',
    majoration: 0.25,
  },
  {
    id: 'nuit50',
    label: 'Jour ouvrable, de nuit',
    plage: '21 h – 6 h',
    majoration: 0.5,
  },
  {
    id: 'reposJour50',
    label: 'Repos hebdomadaire, de jour',
    plage: '6 h – 21 h',
    majoration: 0.5,
  },
  {
    id: 'reposNuit100',
    label: 'Repos hebdomadaire, de nuit',
    plage: '21 h – 6 h',
    majoration: 1,
  },
] as const;

export interface EntreesHS {
  brutBase: number;
  heures: Partial<Record<IdCategorieHS, number>>;
  /** Panier + transport : indemnités versées, hors assiette. */
  indemnites: number;
  annee?: number;
}

export interface LigneHS extends CategorieHS {
  heures: number;
  /** Taux horaire majoré, arrondi au centime avant multiplication. */
  tauxMajore: number;
  montant: number;
}

export interface ResultatHS {
  tauxHoraire: number;
  lignes: LigneHS[];
  totalHS: number;
  brutTotal: number;
  /** Total des gains = brut total + panier + transport. */
  gains: number;
  avecHS: Resultat;
  sansHS: Resultat;
  /** Gain net marginal des heures supplémentaires. */
  gainNet: number;
}

/** Taux horaire de référence : brut de base / 191, arrondi au centime. */
export function tauxHoraire(brutBase: number): number {
  return round2(Math.max(0, brutBase || 0) / HEURES_MENSUELLES);
}

/**
 * Calcule les majorations puis le net par le moteur (profil courant : AMO,
 * sans CIMR ni personne à charge, sans ancienneté). Les HS sont ajoutées au
 * brut de base : elles sont donc cotisables et imposables, comme le bulletin.
 */
export function calcHeuresSupp(entrees: EntreesHS): ResultatHS {
  const brutBase = Math.max(0, entrees.brutBase || 0);
  const indemnites = Math.max(0, entrees.indemnites || 0);
  const taux = tauxHoraire(brutBase);

  const lignes: LigneHS[] = CATEGORIES_HS.map((categorie) => {
    const heures = Math.max(0, entrees.heures[categorie.id] || 0);
    const tauxMajore = round2(taux * (1 + categorie.majoration));
    return {
      ...categorie,
      heures,
      tauxMajore,
      montant: round2(tauxMajore * heures),
    };
  });

  const totalHS = round2(lignes.reduce((somme, ligne) => somme + ligne.montant, 0));
  const brutTotal = round2(brutBase + totalHS);
  const profil = {
    dateEmbauche: '',
    panier: indemnites,
    transport: 0,
    amoOui: true,
    tauxCimr: 0,
    nbCharges: 0,
  };
  const avecHS = calcMensuel({ ...profil, brutBase: brutTotal, annee: entrees.annee });
  const sansHS = calcMensuel({ ...profil, brutBase, annee: entrees.annee });

  return {
    tauxHoraire: taux,
    lignes,
    totalHS,
    brutTotal,
    gains: avecHS.totalGains,
    avecHS,
    sansHS,
    gainNet: round2(avecHS.net - sansHS.net),
  };
}
