// utils/dateUtils.js
// Formatage des dates et heures au fuseau horaire du Cameroun (Africa/Douala, UTC+1).
// Utilisé notamment pour les notifications (emails / SMS) envoyées aux utilisateurs.

const TIMEZONE = 'Africa/Douala';
const LOCALE = 'fr-FR';

/**
 * Normalise une valeur en objet Date.
 * Accepte un objet Date (renvoyé par MySQL) ou une chaîne ("YYYY-MM-DD" ou ISO).
 * @param {Date|string} value
 * @returns {Date|null}
 */
function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;

  if (typeof value === 'string') {
    // Date seule "YYYY-MM-DD" : on l'ancre à midi au Cameroun pour éviter tout décalage de jour.
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return new Date(`${value}T12:00:00+01:00`);
    }
    return new Date(value);
  }

  return new Date(value);
}

/**
 * Formate une date en français long : "lundi 2 juin 2026".
 * @param {Date|string} value
 * @returns {string}
 */
function formatDateFr(value) {
  const d = toDate(value);
  if (!d || isNaN(d.getTime())) return value ? String(value) : '';
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: TIMEZONE,
  }).format(d);
}

/**
 * Formate une heure MySQL ("HH:MM:SS") ou "HH:MM" en "HH:MM".
 * @param {string} value
 * @returns {string}
 */
function formatHeure(value) {
  if (!value) return '';
  return value.toString().substring(0, 5);
}

/**
 * Date et heure courantes au Cameroun : "2 juin 2026 à 14:30".
 * @returns {string}
 */
function maintenantCameroun() {
  const parts = new Intl.DateTimeFormat(LOCALE, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: TIMEZONE,
  }).format(new Date());
  // Remplace le séparateur par défaut (", ") par " à " pour une lecture naturelle.
  return parts.replace(', ', ' à ');
}

/**
 * Renvoie la date (sans l'heure) au format "YYYY-MM-DD" dans le fuseau du Cameroun.
 * @param {Date|string} [value=new Date()]
 * @returns {string}
 */
function toISODateCameroun(value = new Date()) {
  const d = toDate(value) || new Date(value);
  // en-CA produit nativement le format "YYYY-MM-DD".
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

/**
 * Renvoie la date de demain au format "YYYY-MM-DD" dans le fuseau du Cameroun.
 * @returns {string}
 */
function demainISOCameroun() {
  const demain = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return toISODateCameroun(demain);
}

module.exports = {
  TIMEZONE,
  LOCALE,
  toDate,
  formatDateFr,
  formatHeure,
  maintenantCameroun,
  toISODateCameroun,
  demainISOCameroun,
};
