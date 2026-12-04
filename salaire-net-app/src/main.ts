// Page principale — adaptateur de rendu (aucune règle métier, C1).
// Le formulaire (options, défauts, listeners) est partagé avec le comparateur
// via src/formulaire.ts (revue code : anti-duplication).
import { GROUPE_LABELS, calcMensuel, lignesPaie } from './calcul';
import { texteAvertissement } from './avertissements';
import { ANNEE_COURANTE, SMIG_MENSUEL, getBareme } from './baremes';
import { mad, montant, pct } from './format';
import { cableFormulaire, champsFormulaire, lireInputs, preparerFormulaire } from './formulaire';
import './style.css';

const f = champsFormulaire();
const ancAide = document.getElementById('anc-aide')!;
const netMois = document.getElementById('net-mois')!;
const netAn = document.getElementById('net-an')!;
const badgeTranche = document.getElementById('badge-tranche')!;
const badgeSni = document.getElementById('badge-sni')!;
const warningsBox = document.getElementById('warnings')!;
const lignes = document.getElementById('lignes')!;

// C2/D5 : libellés, options et défauts générés depuis baremes.ts.
// Politique : défaut brut = SMIG.
preparerFormulaire(f, SMIG_MENSUEL);
const lfAnnee = document.getElementById('lf-annee')!;
const stampIr = document.getElementById('stamp-ir')!;
const stampTranches = document.getElementById('stamp-tranches')!;
const chipsAnnee = document.getElementById('annee-chips')!;
const noteAnnee = document.getElementById('note-annee')!;

// ADR 0002 — accueil millésimé : défaut = dernière année en vigueur. La
// bascule 2027 suivra la procédure millésime (statut du barème), sans code.
let annee = ANNEE_COURANTE;
const boutonsAnnee = [...chipsAnnee.querySelectorAll<HTMLButtonElement>('[data-annee]')];
for (const btn of boutonsAnnee) {
  btn.addEventListener('click', () => {
    annee = Number(btn.dataset.annee);
    recalc();
  });
}

function recalc(): void {
  const inp = lireInputs(f);
  const r = calcMensuel({ ...inp, annee });

  lfAnnee.textContent = `${r.statut === 'projet' ? 'PLF' : 'LF'} ${r.annee}`;
  stampIr.textContent = `IR ${r.annee}`;
  stampTranches.textContent = `${getBareme(r.annee).irMensuel.length} tranches`;
  noteAnnee.hidden = r.statut !== 'projet';
  for (const btn of boutonsAnnee) {
    const actif = Number(btn.dataset.annee) === r.annee;
    btn.classList.toggle('on', actif);
    btn.setAttribute('aria-pressed', String(actif));
  }

  ancAide.textContent = `Ancienneté : ${r.anciennete.libelle} — prime ${mad(r.primeAnc)}/mois.`;

  netMois.textContent = mad(r.net);
  netAn.textContent = mad(r.annual.net);
  badgeTranche.textContent = `IR ${r.trancheLabel}`;
  badgeSni.textContent = `SNI ${mad(r.sni)}/mois`;

  warningsBox.innerHTML = '';
  for (const a of r.avertissements) {
    const p = document.createElement('p');
    p.className = 'warn';
    p.textContent = texteAvertissement(a);
    warningsBox.appendChild(p);
  }

  // C1 : le modèle de lignes vient de l'interface — ici simple rendu (adapter).
  const rows = lignesPaie(r, { tauxCimr: inp.tauxCimr, amoOui: inp.amoOui, nbCharges: inp.nbCharges });
  lignes.innerHTML = '';
  for (const ligne of rows) {
    if (ligne.groupe) {
      const trG = document.createElement('tr');
      trG.className = 'groupe';
      const tdG = document.createElement('td');
      tdG.colSpan = 4;
      tdG.textContent = GROUPE_LABELS[ligne.groupe];
      trG.appendChild(tdG);
      lignes.appendChild(trG);
    }
    const tr = document.createElement('tr');
    if (ligne.accent) tr.className = 'strong';
    const tdL = document.createElement('td');
    tdL.textContent = ligne.label;
    const tdP = document.createElement('td');
    tdP.className = 'num mono';
    tdP.textContent = ligne.tauxPct === undefined ? '—' : pct(ligne.tauxPct);
    const tdM = document.createElement('td');
    tdM.className = 'num mono';
    tdM.textContent = montant(ligne.mensuel);
    const tdA = document.createElement('td');
    tdA.className = 'num mono';
    tdA.textContent = ligne.annuel === null ? '—' : montant(ligne.annuel);
    tr.append(tdL, tdP, tdM, tdA);
    lignes.appendChild(tr);
  }
}

cableFormulaire(f, recalc);
recalc();
