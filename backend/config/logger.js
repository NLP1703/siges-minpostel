// config/logger.js
// Logger structuré basé sur Winston.
// - En développement : sortie console colorée et lisible.
// - En production : fichiers JSON (logs/error.log, logs/combined.log) + console.
const path = require('path');
const fs = require('fs');
const winston = require('winston');

const logDir = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const isProd = process.env.NODE_ENV === 'production';

const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ level, message, timestamp, stack }) => {
    return `${timestamp} ${level}: ${stack || message}`;
  })
);

const fileFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

const transports = [
  new winston.transports.Console({
    format: isProd ? fileFormat : consoleFormat,
  }),
];

if (isProd) {
  transports.push(
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
      format: fileFormat,
    }),
    new winston.transports.File({
      filename: path.join(logDir, 'combined.log'),
      format: fileFormat,
    })
  );
}

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || (isProd ? 'info' : 'debug'),
  transports,
  // On ne quitte pas le process sur une exception loggée (géré ailleurs).
  exitOnError: false,
  silent: process.env.NODE_ENV === 'test',
});

// Flux compatible avec morgan (stream.write).
logger.stream = {
  write: (message) => logger.http(message.trim()),
};

module.exports = logger;
