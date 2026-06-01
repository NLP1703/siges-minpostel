// routes/authRoutes.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const authController = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');
const { handleValidationErrors } = require('../middlewares/validateMiddleware');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Authentification
 *   description: Inscription, connexion et gestion du profil
 *
 * /api/auth/register:
 *   post:
 *     summary: Créer un compte utilisateur
 *     tags: [Authentification]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nom, prenom, email, motDePasse]
 *             properties:
 *               nom: { type: string, example: Ndongo }
 *               prenom: { type: string, example: Pharel }
 *               email: { type: string, example: user@minpostel.cm }
 *               telephone: { type: string, example: "+237600000000" }
 *               motDePasse: { type: string, example: Passw0rd! }
 *     responses:
 *       201: { description: Compte créé, confirmation requise }
 *       409: { description: Email déjà utilisé }
 *
 * /api/auth/login:
 *   post:
 *     summary: Se connecter et obtenir un token JWT
 *     tags: [Authentification]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, motDePasse]
 *             properties:
 *               email: { type: string, example: admin@siges-minpostel.cm }
 *               motDePasse: { type: string, example: AdminMinpostel123 }
 *     responses:
 *       200: { description: Connexion réussie (token + user) }
 *       401: { description: Identifiants incorrects }
 *       403: { description: Compte non confirmé ou suspendu }
 *
 * /api/auth/me:
 *   get:
 *     summary: Profil de l'utilisateur connecté
 *     tags: [Authentification]
 *     responses:
 *       200: { description: Profil utilisateur }
 *       401: { description: Non authentifié }
 */

// POST /api/auth/register
router.post('/register',
  [
    body('nom').trim().notEmpty().withMessage('Le nom est obligatoire'),
    body('prenom').trim().notEmpty().withMessage('Le prénom est obligatoire'),
    body('email').isEmail().normalizeEmail().withMessage('Email invalide'),
    body('motDePasse')
      .isLength({ min: 8 })
      .withMessage('Le mot de passe doit contenir au minimum 8 caractères')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('Le mot de passe doit contenir minuscules, majuscules et chiffres')
  ],
  handleValidationErrors,
  authController.register
);

// POST /api/auth/login
router.post('/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Email invalide'),
    body('motDePasse').notEmpty().withMessage('Le mot de passe est obligatoire')
  ],
  handleValidationErrors,
  authController.login
);

// GET /api/auth/me
router.get('/me', authMiddleware, authController.me);

// PUT /api/auth/me - Mettre à jour son propre profil
router.put('/me',
  authMiddleware,
  [
    body('nom').optional().trim().isLength({ min: 2 }).withMessage('Le nom doit contenir au minimum 2 caractères'),
    body('prenom').optional().trim().isLength({ min: 2 }).withMessage('Le prénom doit contenir au minimum 2 caractères'),
    body('telephone').optional().trim()
  ],
  handleValidationErrors,
  authController.updateMe
);

// PUT /api/auth/me/password - Changer son propre mot de passe
router.put('/me/password',
  authMiddleware,
  [
    body('motDePasseActuel').notEmpty().withMessage('Le mot de passe actuel est obligatoire'),
    body('nouveauMotDePasse')
      .isLength({ min: 8 })
      .withMessage('Le nouveau mot de passe doit contenir au minimum 8 caractères')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('Le mot de passe doit contenir minuscules, majuscules et chiffres')
  ],
  handleValidationErrors,
  authController.updateMyPassword
);

// POST /api/auth/verify-otp - Vérifier le code OTP
router.post('/verify-otp',
  [
    body('email').isEmail().normalizeEmail().withMessage('Email invalide'),
    body('code').isLength({ min: 6, max: 6 }).withMessage('Le code doit contenir 6 chiffres')
  ],
  handleValidationErrors,
  authController.verifyOtp
);

// POST /api/auth/resend-otp - Renvoyer le code OTP
router.post('/resend-otp',
  [
    body('email').isEmail().normalizeEmail().withMessage('Email invalide')
  ],
  handleValidationErrors,
  authController.resendOtp
);

module.exports = router;
