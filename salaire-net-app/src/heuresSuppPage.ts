// Build 6/7 — entrée de /heures-supplementaires : outil « HS → net ».
// Aucun chiffre métier ici : tout vient de src/heuresSupp.ts (majorations
// art. 201 + moteur de paie inchangé) et de src/format.ts (D2). Le HTML
// initial est déjà stampé au build avec le cas 10 000 MAD / 10 h à +25 % :
// ce module ne fait que rendre le même calcul en direct, sans réseau.
import { AMO, CNSS } from './baremes';
import { round2 } from './calcul';
import { court, mad, montant } from './format';
import { CATEGORIES_HS, calcHeuresSupp, type IdCategorieHS } from './heuresSupp';
import './style.css';

/** Valeur numérique d'un champ (vide ou invalide = 0, jamais de NaN affiché). */
const valeur = (id: string): number => {
  const el = document.getElementById(id) as HTMLInputElement | null;
  const n = Number(el?.value ?? 0);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
};

const setId = (id: string, texte: string): void => {
  const el = document.getElementById(id);
  if (el) el.textContent = texte;
};

const idsHeures: Record<IdCategorieHS, string> = {
  jour25: 'hs-jour25',
  nuit50: 'hs-nuit50',
  reposJour50: 'hs-reposJour50',
  reposNuit100: 'hs-reposNuit100',
};

const corpsHS = document.getElementById('lignes-hs')!;
const corpsBulletin = document.getElementById('lignes-bulletin')!;

/** Ligne de tableau (3 cellules pour les HS, 2 pour le bulletin). */
const ligne = (cellules: string[], classe = ''): HTMLTableRowElement => {
  const tr = document.createElement('tr');
  if (classe) tr.className = classe;
  for (const [index, texte] of cellules.entries()) {
    const td = document.createElement('td');
    if (index > 0) td.className = 'num mono';
    td.textContent = texte;
    tr.appendChild(td);
  }
  return tr;
};

function recalc(): void {
  const r = calcHeuresSupp({
    brutBase: valeur('brut'),
    indemnites: valeur('indemnites'),
    heures: {
      jour25: valeur(idsHeures.jour25),
      nuit50: valeur(idsHeures.nuit50),
      reposJour50: valeur(idsHeures.reposJour50),
      reposNuit100: valeur(idsHeures.reposNuit100),
    },
  });

  setId('net-avec', mad(r.avecHS.net));
  setId('net-sans', mad(r.sansHS.net));
  setId('gain', `${r.gainNet > 0 ? '+' : ''}${mad(r.gainNet)}`);
  const retenues = round2(r.totalHS - r.gainNet);
  setId(
    'gain-detail',
    r.totalHS === 0
      ? 'Ajoutez des heures supplémentaires'
      : `sur ${montant(r.totalHS)} MAD de brut · ${montant(retenues)} de cotisations et IR`,
  );

  setId('badge-taux', `${montant(r.tauxHoraire)} MAD/h`);
  setId(
    'badge-hs',
    r.totalHS === 0 ? 'Aucune heure supplémentaire' : `${montant(r.totalHS)} MAD de HS`,
  );
  setId('badge-tranche', r.avecHS.trancheLabel);

  // Taux majorés affichés sous chaque champ : suivent le brut saisi.
  for (const categorie of CATEGORIES_HS) {
    const calcul = r.lignes.find((l) => l.id === categorie.id)!;
    setId(
      `taux-${categorie.id}`,
      `+${court(categorie.majoration * 100)} % · ${montant(calcul.tauxMajore)} MAD/h`,
    );
  }

  corpsHS.replaceChildren(
    ...r.lignes.map((l) =>
      ligne([
        `${l.label} (${l.plage})`,
        court(l.heures),
        montant(l.montant),
      ]),
    ),
    ligne(['Total heures supplémentaires', '', montant(r.totalHS)], 'strong'),
  );

  const bulletin: string[][] = [];
  for (const l of r.lignes) {
    if (l.heures === 0) continue;
    bulletin.push([
      `Heures supplémentaires (${court(l.heures)} h × ${montant(l.tauxMajore)})`,
      `+${montant(l.montant)}`,
    ]);
  }
  bulletin.push(
    ['Brut total (SBI)', montant(r.avecHS.sbi)],
    ['Panier + transport', `+${montant(round2(r.gains - r.avecHS.sbi))}`],
    ['Total gains', montant(r.avecHS.totalGains)],
    [`CNSS (${court(CNSS.taux * 100)} %, plafonnée)`, `−${montant(r.avecHS.cnss)}`],
    [`AMO (${court(AMO.taux * 100)} %)`, `−${montant(r.avecHS.amo)}`],
    [
      `Frais professionnels (${court(r.avecHS.tauxFP * 100)} %, déduction fiscale)`,
      montant(r.avecHS.fp),
    ],
    ["SNI (assiette de l'IR)", montant(r.avecHS.sni)],
    [
      `IR net (${r.avecHS.trancheLabel})`,
      r.avecHS.irNet === 0 ? montant(0) : `−${montant(r.avecHS.irNet)}`,
    ],
    ['Net à payer', montant(r.avecHS.net)],
  );

  corpsBulletin.replaceChildren(
    ...bulletin.map(([label, valeurLigne]) => {
      const forte =
        label === 'Brut total (SBI)' || label === 'Total gains' || label === "SNI (assiette de l'IR)";
      return ligne([label, valeurLigne], label === 'Net à payer' ? 'net-row' : forte ? 'strong' : '');
    }),
  );
}

for (const el of document.querySelectorAll<HTMLInputElement>('input[type="number"]')) {
  el.addEventListener('input', recalc);
}
recalc();
