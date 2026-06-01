// config/jwt.js
require('dotenv').config();

const DEFAULT_SECRET = 'default_secret_key_change_in_production_minimum_64_chars';
const secret = process.env.JWT_SECRET || DEFAULT_SECRET;

// En production, on refuse de démarrer avec le secret par défaut ou un secret trop court.
if (process.env.NODE_ENV === 'production') {
  if (secret === DEFAULT_SECRET) {
    throw new Error(
      'JWT_SECRET non défini en production. Définissez une clé forte dans les variables d\'environnement.'
    );
  }
  if (secret.length < 32) {
    throw new Error('JWT_SECRET trop court en production (minimum 32 caractères recommandé).');
  }
}

module.exports = {
  SECRET: secret,
  EXPIRY: process.env.JWT_EXPIRY || '8h',
  ALGORITHM: 'HS256',
};
