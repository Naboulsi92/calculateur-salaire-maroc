import { describe, expect, it } from 'vitest';
import {
  CATEGORIES_HS,
  HEURES_MENSUELLES,
  calcHeuresSupp,
  tauxHoraire,
} from '../src/heuresSupp';

// Build 6/7 — contrat de src/heuresSupp.ts : majorations de l'article 201,
// taux horaire sur 191 h, HS ajoutées au brut puis passées au moteur de paie.
// Les oracles sont ceux du build (03/12/2026), re-vérifiés indépendamment par
// scripts/chiffres-heures-supp.mjs à chaque déploiement.

const cas = (
  brutBase: number,
  heures: Parameters<typeof calcHeuresSupp>[0]['heures'],
  annee = 2026,
  indemnites = 1000,
) => calcHeuresSupp({ brutBase, heures, indemnites, annee });

describe('heures supplémentaires — taux horaire et article 201', () => {
  it('diviseur 191 h et taux horaire arrondi au centime', () => {
    expect(HEURES_MENSUELLES).toBe(191);
    expect(tauxHoraire(10000)).toBe(52.36);
    expect(tauxHoraire(5000)).toBe(26.18);
    expect(tauxHoraire(0)).toBe(0);
    expect(tauxHoraire(-100)).toBe(0); // entrée négative neutralisée
  });

  it('quatre catégories légales, dans l’ordre 25 / 50 / 50 / 100 %', () => {
    expect(CATEGORIES_HS.map((c) => [c.id, c.majoration])).toEqual([
      ['jour25', 0.25],
      ['nuit50', 0.5],
      ['reposJour50', 0.5],
      ['reposNuit100', 1],
    ]);
  });

  it('taux majorés à 10 000 MAD : 65,45 / 78,54 / 78,54 / 104,72', () => {
    expect(cas(10000, {}).lignes.map((l) => l.tauxMajore)).toEqual([
      65.45, 78.54, 78.54, 104.72,
    ]);
  });

  it('arrondit le taux majoré AVANT de multiplier (5 000 → 32,73 × 3 h)', () => {
    const r = cas(5000, { jour25: 3 }, 2026, 0);
    const ligne = r.lignes[0];
    expect(ligne.tauxMajore).toBe(32.73);
    expect(ligne.montant).toBe(98.19);
    expect(r.totalHS).toBe(98.19);
  });
});

describe('heures supplémentaires — net par le moteur (profil courant)', () => {
  it('10 h à +25 % sur 10 000 MAD : 654,50 de HS, +496,89 de net', () => {
    const r = cas(10000, { jour25: 10 });
    expect(r.totalHS).toBe(654.5);
    expect(r.brutTotal).toBe(10654.5);
    expect(r.sansHS.net).toBe(9903.64);
    expect(r.avecHS.net).toBe(10400.53);
    expect(r.gainNet).toBe(496.89);
    expect(r.avecHS.trancheLabel).toBe('T4 · 30%');
    // Détail des prélèvements marginaux : AMO +14,79, IR +142,82, CNSS plafonnée.
    expect(r.avecHS.amo - r.sansHS.amo).toBeCloseTo(14.79, 2);
    expect(r.avecHS.irNet - r.sansHS.irNet).toBeCloseTo(142.82, 2);
    expect(r.avecHS.cnss).toBe(r.sansHS.cnss);
  });

  it('10 h à +50 % : 785,40 de HS, +596,26 de net', () => {
    const r = cas(10000, { nuit50: 10 });
    expect(r.totalHS).toBe(785.4);
    expect(r.avecHS.net).toBe(10499.9);
    expect(r.gainNet).toBe(596.26);
  });

  it('10 h à +100 % : 1 047,20 de HS, +795,01 de net', () => {
    const r = cas(10000, { reposNuit100: 10 });
    expect(r.totalHS).toBe(1047.2);
    expect(r.avecHS.net).toBe(10698.65);
    expect(r.gainNet).toBe(795.01);
  });

  it('sans heure supplémentaire : net identique, gain nul', () => {
    const r = cas(10000, {});
    expect(r.totalHS).toBe(0);
    expect(r.gainNet).toBe(0);
    expect(r.avecHS.net).toBe(r.sansHS.net);
  });

  it('les indemnités hors assiette ne changent ni le total HS ni le gain net', () => {
    const sans = cas(10000, { jour25: 10 }, 2026, 0);
    const avec = cas(10000, { jour25: 10 }, 2026, 1000);
    expect(avec.totalHS).toBe(sans.totalHS);
    expect(avec.gainNet).toBe(sans.gainNet);
    // Elles s'ajoutent au net sans toucher au SNI.
    expect(avec.avecHS.sni).toBe(sans.avecHS.sni);
    expect(avec.avecHS.net - sans.avecHS.net).toBeCloseTo(1000, 2);
  });

  it('millésime 2027 (PLF) : même brut, IR plus bas, gain 519,58', () => {
    const r = cas(10000, { jour25: 10 }, 2027);
    expect(r.totalHS).toBe(654.5);
    expect(r.sansHS.net).toBe(10346.35);
    expect(r.avecHS.net).toBe(10865.93);
    expect(r.gainNet).toBe(519.58);
    expect(r.avecHS.irNet).toBe(278.98);
    expect(r.avecHS.trancheLabel).toBe('T3 · 20%');
  });

  it('au SMIG : 10 h à +25 % = 224,00 de HS et +208,90 de net', () => {
    const r = cas(3422.72, { jour25: 10 });
    expect(r.tauxHoraire).toBe(17.92);
    expect(r.lignes[0].tauxMajore).toBe(22.4);
    expect(r.totalHS).toBe(224);
    expect(r.sansHS.net).toBe(4192.03);
    expect(r.avecHS.net).toBe(4400.93);
    expect(r.gainNet).toBe(208.9);
    expect(r.avecHS.irNet).toBe(0);
  });

  it('total = somme des lignes (plusieurs catégories le même mois)', () => {
    const r = cas(10000, { jour25: 2, nuit50: 3, reposJour50: 1, reposNuit100: 4 });
    const somme = r.lignes.reduce((total, ligne) => total + ligne.montant, 0);
    expect(r.totalHS).toBeCloseTo(somme, 2);
    expect(r.brutTotal).toBeCloseTo(10000 + somme, 2);
  });
});
