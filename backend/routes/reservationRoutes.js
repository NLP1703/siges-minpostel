// routes/reservationRoutes.js
const express = require('express');
const { body } = require('express-validator');
const reservationController = require('../controllers/reservationController');
const authMiddleware = require('../middlewares/authMiddleware');
const { checkRole } = require('../middlewares/roleMiddleware');
const { handleValidationErrors } = require('../middlewares/validateMiddleware');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Réservations
 *   description: Gestion des réservations de salles
 *
 * /api/reservations:
 *   get:
 *     summary: Lister les réservations (les siennes, ou toutes si admin)
 *     tags: [Réservations]
 *     responses:
 *       200:
 *         description: Liste des réservations
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Reservation' }
 *   post:
 *     summary: Créer une réservation
 *     tags: [Réservations]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/Reservation' }
 *     responses:
 *       201: { description: Réservation créée (en attente de validation) }
 *       409: { description: Créneau indisponible }
 *
 * /api/reservations/{id}/valider:
 *   put:
 *     summary: Valider une réservation (admin)
 *     tags: [Réservations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Réservation validée }
 *       403: { description: Accès réservé aux administrateurs }
 */

// GET /api/reservations
router.get('/', authMiddleware, reservationController.getAll);

// POST /api/reservations (user)
router.post('/', authMiddleware,
  [
    body('salle_id').isInt({ min: 1 }).withMessage('salle_id invalide'),
    body('date').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Format date invalide (YYYY-MM-DD)'),
    body('heure_debut').matches(/^\d{2}:\d{2}$/).withMessage('Format heure_debut invalide (HH:MM)'),
    body('heure_fin').matches(/^\d{2}:\d{2}$/).withMessage('Format heure_fin invalide (HH:MM)'),
    body('objet').trim().isLength({ min: 3 }).withMessage('L\'objet doit contenir au minimum 3 caractères'),
    body('nb_participants').isInt({ min: 1 }).withMessage('nb_participants doit être au minimum 1')
  ],
  handleValidationErrors,
  reservationController.create
);

// POST /api/reservations/recurrentes (user) — crée une série de réservations
router.post('/recurrentes', authMiddleware,
  [
    body('salle_id').isInt({ min: 1 }).withMessage('salle_id invalide'),
    body('date').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Format date invalide (YYYY-MM-DD)'),
    body('heure_debut').matches(/^\d{2}:\d{2}$/).withMessage('Format heure_debut invalide (HH:MM)'),
    body('heure_fin').matches(/^\d{2}:\d{2}$/).withMessage('Format heure_fin invalide (HH:MM)'),
    body('objet').trim().isLength({ min: 3 }).withMessage('L\'objet doit contenir au minimum 3 caractères'),
    body('nb_participants').isInt({ min: 1 }).withMessage('nb_participants doit être au minimum 1'),
    body('recurrence.type').isIn(['quotidienne', 'hebdomadaire', 'mensuelle']).withMessage('Type de récurrence invalide'),
    body('recurrence.occurrences').isInt({ min: 1, max: 52 }).withMessage('occurrences doit être compris entre 1 et 52')
  ],
  handleValidationErrors,
  reservationController.creerRecurrentes
);

// PUT /api/reservations/:id/valider (admin)
router.put('/:id/valider', authMiddleware, checkRole('admin'), reservationController.valider);

// PUT /api/reservations/:id/refuser (admin)
router.put('/:id/refuser', authMiddleware, checkRole('admin'),
  [
    body('motif_refus').trim().isLength({ min: 10 }).withMessage('Le motif doit contenir au minimum 10 caractères')
  ],
  handleValidationErrors,
  reservationController.refuser
);

// GET /api/reservations/export/:format (admin) — export Excel/PDF des réservations
router.get('/export/:format', authMiddleware, checkRole('admin'), reservationController.exporter);

// GET /api/reservations/:id/audit (admin) — journal d'audit d'une réservation
router.get('/:id/audit', authMiddleware, checkRole('admin'), reservationController.getAudit);

// PUT /api/reservations/:id/annuler (admin) — annule une réservation en_attente ou validee
router.put('/:id/annuler', authMiddleware, checkRole('admin'),
  [
    body('motif_annulation').trim().isLength({ min: 10 }).withMessage('Le motif doit contenir au minimum 10 caractères')
  ],
  handleValidationErrors,
  reservationController.annulerParAdmin
);

// PUT /api/reservations/:id (user propriétaire, en_attente uniquement)
router.put('/:id', authMiddleware,
  [
    body('salle_id').optional().isInt({ min: 1 }).withMessage('salle_id invalide'),
    body('date').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Format date invalide (YYYY-MM-DD)'),
    body('heure_debut').optional().matches(/^\d{2}:\d{2}$/).withMessage('Format heure_debut invalide (HH:MM)'),
    body('heure_fin').optional().matches(/^\d{2}:\d{2}$/).withMessage('Format heure_fin invalide (HH:MM)'),
    body('objet').optional().trim().isLength({ min: 3 }).withMessage('L\'objet doit contenir au minimum 3 caractères'),
    body('nb_participants').optional().isInt({ min: 1 }).withMessage('nb_participants doit être au minimum 1')
  ],
  handleValidationErrors,
  reservationController.modifier
);

// DELETE /api/reservations/:id (user propriétaire)
router.delete('/:id', authMiddleware, reservationController.supprimer);

module.exports = router;
