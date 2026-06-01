// utils/errorHandler.js
const logger = require('../config/logger');

class ApiError extends Error {
  constructor(message, statusCode, errors = null) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors; // Pour les erreurs de validation
  }
}

const handleError = (res, error) => {
  // Les ApiError sont des erreurs "métier" attendues -> log léger.
  if (error instanceof ApiError) {
    logger.warn(`ApiError ${error.statusCode}: ${error.message}`);
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.errors && { errors: error.errors }),
    });
  }

  // Erreur MySQL : doublon
  if (error.code === 'ER_DUP_ENTRY') {
    logger.warn(`Doublon SQL: ${error.message}`);
    return res.status(409).json({
      success: false,
      message: 'Cette ressource existe déjà',
      type: 'DUPLICATE_ENTRY',
    });
  }

  // Erreur inattendue -> log complet avec stack.
  logger.error(error.stack || error.message || String(error));

  return res.status(500).json({
    success: false,
    message: 'Erreur serveur interne',
    ...(process.env.NODE_ENV === 'development' && { details: error.message }),
  });
};

module.exports = { ApiError, handleError };
