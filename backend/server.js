// server.js
// Fuseau horaire de la plateforme : Cameroun (Africa/Douala, UTC+1, sans heure d'été).
// Défini avant tout require afin que toutes les dates (logs, new Date(), MySQL) utilisent l'heure du Cameroun.
process.env.TZ = process.env.TZ || 'Africa/Douala';

require('dotenv').config();
const app = require('./app');
const logger = require('./config/logger');
const notificationService = require('./services/notificationService');
const scheduler = require('./services/scheduler');

const PORT = process.env.PORT || 5000;

// Test de la configuration du service de notifications.
notificationService
  .testConnection()
  .then((isValid) => {
    if (isValid) {
      logger.info('Service de notifications configuré');
    } else {
      logger.warn('Service de notifications non opérationnel - vérifiez .env');
    }
  })
  .catch((err) => logger.warn(`Service de notifications indisponible: ${err.message}`));

// Démarrer le serveur
const server = app.listen(PORT, () => {
  logger.info(`Serveur SIGES-MINPOSTEL démarré sur le port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.info(`Documentation API: http://localhost:${PORT}/api/docs`);

  // Démarrer les tâches planifiées (rappels automatiques).
  scheduler.demarrer();
});

// Graceful shutdown
const shutdown = (signal) => {
  logger.info(`Signal ${signal} reçu, arrêt du serveur...`);
  server.close(() => {
    logger.info('Serveur arrêté proprement');
    process.exit(0);
  });
  // Forcer la fermeture si le serveur ne se ferme pas à temps.
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Filets de sécurité globaux.
process.on('unhandledRejection', (reason) => {
  logger.error(`Rejet de promesse non géré: ${reason}`);
});
process.on('uncaughtException', (err) => {
  logger.error(`Exception non capturée: ${err.stack || err.message}`);
  process.exit(1);
});

module.exports = server;
