// config/swagger.js
// Documentation OpenAPI générée à partir des annotations JSDoc dans les routes.
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const path = require('path');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SIGES-MINPOSTEL API',
      version: '1.0.0',
      description:
        'API REST de la plateforme de réservation de salles SIGES-MINPOSTEL. '
        + 'Authentification par JWT (Bearer). Voir /api/docs pour tester les endpoints.',
      contact: { name: 'SIGES Team' },
      license: { name: 'MIT' },
    },
    servers: [
      { url: 'http://localhost:5000', description: 'Développement local' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Erreur: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Message d\'erreur' },
          },
        },
        Utilisateur: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            nom: { type: 'string', example: 'Ndongo' },
            prenom: { type: 'string', example: 'Pharel' },
            email: { type: 'string', example: 'user@minpostel.cm' },
            telephone: { type: 'string', example: '+237600000000' },
            role: { type: 'string', enum: ['user', 'admin'], example: 'user' },
          },
        },
        Salle: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            nom: { type: 'string', example: 'Salle de Réunion A' },
            capacite: { type: 'integer', example: 10 },
            equipements: { type: 'array', items: { type: 'string' } },
            photo_url: { type: 'string' },
            actif: { type: 'boolean', example: true },
          },
        },
        Reservation: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            utilisateur_id: { type: 'integer', example: 1 },
            salle_id: { type: 'integer', example: 1 },
            date: { type: 'string', format: 'date', example: '2026-06-01' },
            heure_debut: { type: 'string', example: '08:00' },
            heure_fin: { type: 'string', example: '10:00' },
            objet: { type: 'string', example: 'Réunion de service' },
            nb_participants: { type: 'integer', example: 8 },
            statut: {
              type: 'string',
              enum: ['en_attente', 'validee', 'refusee'],
              example: 'en_attente',
            },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: [path.join(__dirname, '..', 'routes', '*.js')],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = { swaggerUi, swaggerSpec };
