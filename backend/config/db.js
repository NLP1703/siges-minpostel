require('dotenv').config();
const mysql = require('mysql2/promise');
const logger = require('./logger');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'siges_minpostel',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelayMs: 0,
  charset: 'utf8mb4',
});

// Test de la connexion au démarrage (sauf en environnement de test).
if (process.env.NODE_ENV !== 'test') {
  pool
    .getConnection()
    .then((connection) => {
      logger.info('Connexion MySQL établie avec succès');
      connection.release();
    })
    .catch((err) => {
      logger.error(`Erreur connexion MySQL: ${err.message}`);
      process.exit(1);
    });
}

module.exports = pool;
