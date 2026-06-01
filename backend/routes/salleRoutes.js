// routes/salleRoutes.js
const express = require('express');
const { body } = require('express-validator');
const salleController = require('../controllers/salleController');
const authMiddleware = require('../middlewares/authMiddleware');
const { checkRole } = require('../middlewares/roleMiddleware');
const { handleValidationErrors } = require('../middlewares/validateMiddleware');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Salles
 *   description: Gestion des salles de réunion
 *
 * /api/salles:
 *   get:
 *     summary: Lister toutes les salles
 *     tags: [Salles]
 *     responses:
 *       200:
 *         description: Liste des salles
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Salle' }
 *   post:
 *     summary: Créer une salle (admin)
 *     tags: [Salles]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/Salle' }
 *     responses:
 *       201: { description: Salle créée }
 *       403: { description: Accès réservé aux administrateurs }
 *
 * /api/salles/{id}/disponibilites:
 *   get:
 *     summary: Créneaux disponibles d'une salle pour une date
 *     tags: [Salles]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *       - in: query
 *         name: date
 *         schema: { type: string, format: date }
 *     responses:
 *       200: { description: Liste des créneaux avec leur statut }
 */

// GET /api/salles
router.get('/', authMiddleware, salleController.getAll);

// GET /api/salles/:id
router.get('/:id', authMiddleware, salleController.getById);

// GET /api/salles/:id/disponibilites
router.get('/:id/disponibilites', authMiddleware, salleController.getDisponibilites);

// POST /api/salles (admin uniquement)
router.post('/', authMiddleware, checkRole('admin'),
  [
    body('nom').trim().notEmpty().withMessage('Le nom est obligatoire'),
    body('capacite').isInt({ min: 1 }).withMessage('La capacité doit être un entier positif'),
    body('equipements').optional().isArray().withMessage('Les équipements doivent être un tableau')
  ],
  handleValidationErrors,
  salleController.create
);

// PUT /api/salles/:id (admin uniquement)
router.put('/:id', authMiddleware, checkRole('admin'),
  [
    body('nom').optional().trim().notEmpty(),
    body('capacite').optional().isInt({ min: 1 }),
    body('equipements').optional().isArray()
  ],
  handleValidationErrors,
  salleController.update
);

// DELETE /api/salles/:id (admin uniquement)
router.delete('/:id', authMiddleware, checkRole('admin'), salleController.delete);

module.exports = router;
