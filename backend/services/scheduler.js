// services/scheduler.js
/**
 * Planificateur de tâches récurrentes (cron).
 * Démarré depuis server.js (jamais en environnement de test).
 */
const cron = require('node-cron');
const reminderService = require('./reminderService');
const logger = require('../config/logger');

const { TIMEZONE } = require('../utils/dateUtils');

class Scheduler {
  /**
   * Enregistre et démarre les tâches planifiées.
   */
  demarrer() {
    // Rappels : tous les jours à 08:00 (heure du Cameroun).
    cron.schedule(
      '0 8 * * *',
      async () => {
        try {
          const res = await reminderService.envoyerRappels();
          logger.info(`Rappels envoyés (${res.date}) : ${res.envoyes}/${res.total}`);
        } catch (error) {
          logger.error(`Échec de l'envoi des rappels : ${error.message}`);
        }
      },
      { timezone: TIMEZONE }
    );

    logger.info('Planificateur de tâches démarré (rappels quotidiens à 08:00)');
  }
}

module.exports = new Scheduler();
