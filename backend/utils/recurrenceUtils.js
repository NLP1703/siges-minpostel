// utils/recurrenceUtils.js
/**
 * Génération des dates d'une série de réservations récurrentes.
 */

const TYPES_VALIDES = ['quotidienne', 'hebdomadaire', 'mensuelle'];
const MAX_OCCURRENCES = 52;

/**
 * Ajoute un intervalle à une date "YYYY-MM-DD" selon le type de récurrence.
 * @param {string} dateISO Format "YYYY-MM-DD"
 * @param {string} type quotidienne | hebdomadaire | mensuelle
 * @param {number} pas Nombre d'intervalles à ajouter
 * @returns {string} Nouvelle date "YYYY-MM-DD"
 */
function ajouterIntervalle(dateISO, type, pas) {
  const [annee, mois, jour] = dateISO.split('-').map(Number);
  // Ancrage à midi UTC pour éviter tout décalage de jour lié au fuseau.
  const d = new Date(Date.UTC(annee, mois - 1, jour, 12, 0, 0));

  if (type === 'quotidienne') {
    d.setUTCDate(d.getUTCDate() + pas);
  } else if (type === 'hebdomadaire') {
    d.setUTCDate(d.getUTCDate() + pas * 7);
  } else if (type === 'mensuelle') {
    d.setUTCMonth(d.getUTCMonth() + pas);
  }

  return d.toISOString().slice(0, 10);
}

/**
 * Génère la liste des dates d'une série récurrente (la première date incluse).
 * @param {string} dateDebut Format "YYYY-MM-DD"
 * @param {string} type quotidienne | hebdomadaire | mensuelle
 * @param {number} occurrences Nombre total d'occurrences (1..52)
 * @returns {string[]} Dates au format "YYYY-MM-DD"
 */
function genererDatesRecurrentes(dateDebut, type, occurrences) {
  if (!TYPES_VALIDES.includes(type)) {
    throw new Error(`Type de récurrence invalide : ${type}`);
  }
  const n = parseInt(occurrences, 10);
  if (!Number.isInteger(n) || n < 1 || n > MAX_OCCURRENCES) {
    throw new Error(`Le nombre d'occurrences doit être compris entre 1 et ${MAX_OCCURRENCES}`);
  }

  const dates = [];
  for (let i = 0; i < n; i++) {
    dates.push(ajouterIntervalle(dateDebut, type, i));
  }
  return dates;
}

module.exports = {
  TYPES_VALIDES,
  MAX_OCCURRENCES,
  genererDatesRecurrentes,
};
