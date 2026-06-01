// tests/integration/app.test.js
const request = require('supertest');

// On mocke la couche modèle pour ne pas dépendre d'une vraie base MySQL.
jest.mock('../../models/Utilisateur', () => ({
  findByEmail: jest.fn(),
  creer: jest.fn(),
}));

const app = require('../../app');

describe('Application Express — tests d\'intégration', () => {
  describe('GET /health', () => {
    it('répond 200 avec un statut OK', async () => {
      const res = await request(app).get('/health');
      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('OK');
    });
  });

  describe('Route inconnue', () => {
    it('répond 404 avec un message structuré', async () => {
      const res = await request(app).get('/route-inexistante');
      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/register — validation', () => {
    it('refuse une inscription avec un email invalide (400)', async () => {
      const res = await request(app).post('/api/auth/register').send({
        nom: 'Test',
        prenom: 'User',
        email: 'pas-un-email',
        motDePasse: 'Passw0rd!',
      });
      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(Array.isArray(res.body.errors)).toBe(true);
    });

    it('refuse un mot de passe trop faible (400)', async () => {
      const res = await request(app).post('/api/auth/register').send({
        nom: 'Test',
        prenom: 'User',
        email: 'valide@minpostel.cm',
        motDePasse: '123',
      });
      expect(res.statusCode).toBe(400);
    });
  });

  describe('Routes protégées', () => {
    it('refuse l\'accès à /api/auth/me sans token (401)', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.statusCode).toBe(401);
    });

    it('refuse un token invalide (401)', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer token.invalide.ici');
      expect(res.statusCode).toBe(401);
    });
  });
});
