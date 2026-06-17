// services/reminderService.js
/**
 * Envoi des rappels de réservation 24 h avant la réunion.
 * Conçu pour être déclenché par un cron quotidien (voir services/scheduler.js).
 */
const ReservationModel = require('../models/Reservation');
const notificationService = require('./notificationService');
const smsService = require('./smsService');
const { demainISOCameroun } = require('../utils/dateUtils');

class ReminderService {
  /**
   * Envoie un rappel (email + SMS) pour chaque réservation validée de demain.
   * Les erreurs d'envoi par réservation n'interrompent pas le lot.
   * @returns {Promise<{date: string, total: number, envoyes: number}>}
   */
  async envoyerRappels() {
    const date = demainISOCameroun();
    const reservations = await ReservationModel.findForRappel(date);

    let envoyes = 0;
    for (const r of reservations) {
      const utilisateur = {
        email: r.email,
        telephone: r.telephone,
        prenom: r.utilisateur_prenom,
        nom: r.utilisateur_nom
      };
      const salle = { nom: r.salle_nom };

      try {
        await notificationService.notifierRappelReservation(utilisateur, r, salle);
        await smsService.notifierRappelReservation(utilisateur, r, salle);
        envoyes++;
      } catch (error) {
        console.error(`❌ Rappel échoué pour la réservation ${r.id}:`, error);
      }
    }

    return { date, total: reservations.length, envoyes };
  }
}

module.exports = new ReminderService();
