// controllers/authController.js
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const UtilisateurModel = require('../models/Utilisateur');
const { ApiError, handleError } = require('../utils/errorHandler');
const jwtConfig = require('../config/jwt');

exports.register = async (req, res) => {
  try {
    const { nom, prenom, email, telephone, motDePasse } = req.body;

    // Vérifier si l'email existe déjà
    const utilisateurExistant = await UtilisateurModel.findByEmail(email);
    if (utilisateurExistant) {
      throw new ApiError('Email déjà utilisé', 409);
    }

    // Créer l'utilisateur (non confirmé par défaut)
    const utilisateur = await UtilisateurModel.creer({
      nom,
      prenom,
      email,
      telephone,
      motDePasse
    });

    res.status(201).json({
      success: true,
      message: 'Compte créé avec succès. Veuillez vérifier votre email pour le code de confirmation.',
      userId: utilisateur.id,
      requiresConfirmation: true
    });
  } catch (error) {
    handleError(res, error);
  }
};

// Vérification du code OTP
exports.verifyOtp = async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      throw new ApiError('Email et code OTP requis', 400);
    }

    const result = await UtilisateurModel.verifyOtp(email, code);

    if (!result.valid) {
      return res.status(400).json({
        success: false,
        message: result.message,
        expired: result.expired || false
      });
    }

    res.json({
      success: true,
      message: result.message,
      user: result.user
    });
  } catch (error) {
    handleError(res, error);
  }
};

// Renvoi du code OTP
exports.resendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      throw new ApiError('Email requis', 400);
    }

    const result = await UtilisateurModel.resendOtp(email);

    res.json({
      success: true,
      message: 'Nouveau code de confirmation envoyé par email'
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.login = async (req, res) => {
  try {
    const { email, motDePasse } = req.body;

    // Trouver l'utilisateur
    const utilisateur = await UtilisateurModel.findByEmail(email);
    if (!utilisateur) {
      throw new ApiError('Email ou mot de passe incorrect', 401);
    }

    // Vérifier le mot de passe
    const motDePasseValide = await UtilisateurModel.verifierMotDePasse(
      motDePasse,
      utilisateur.mot_de_passe
    );
    if (!motDePasseValide) {
      throw new ApiError('Email ou mot de passe incorrect', 401);
    }

    // Vérifier que le compte est actif
    if (!utilisateur.actif) {
      throw new ApiError('Compte suspendu', 403);
    }

    // Vérifier que le compte est confirmé
    if (!utilisateur.confirme) {
      return res.status(403).json({
        success: false,
        message: 'Compte non confirmé. Veuillez vérifier votre email.',
        requiresConfirmation: true,
        email: email
      });
    }

    // Générer le JWT
    const token = jwt.sign(
      {
        id: utilisateur.id,
        email: utilisateur.email,
        nom: utilisateur.nom,
        prenom: utilisateur.prenom,
        role: utilisateur.role
      },
      jwtConfig.SECRET,
      {
        algorithm: jwtConfig.ALGORITHM,
        expiresIn: jwtConfig.EXPIRY
      }
    );

    res.json({
      success: true,
      token,
      user: {
        id: utilisateur.id,
        nom: utilisateur.nom,
        prenom: utilisateur.prenom,
        email: utilisateur.email,
        telephone: utilisateur.telephone,
        role: utilisateur.role
      }
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.me = async (req, res) => {
  try {
    const utilisateur = await UtilisateurModel.findById(req.user.id);
    
    if (!utilisateur) {
      throw new ApiError('Utilisateur non trouvé', 404);
    }

    res.json({
      success: true,
      user: utilisateur
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.updateMe = async (req, res) => {
  try {
    const { nom, prenom, telephone } = req.body;
    const userId = req.user.id;

    // Vérifier que l'utilisateur existe
    const utilisateur = await UtilisateurModel.findById(userId);
    if (!utilisateur) {
      throw new ApiError('Utilisateur non trouvé', 404);
    }

    // Mettre à jour uniquement les champs fournis
    const updateData = {};
    if (nom !== undefined) updateData.nom = nom;
    if (prenom !== undefined) updateData.prenom = prenom;
    if (telephone !== undefined) updateData.telephone = telephone;

    const utilisateurMisAJour = await UtilisateurModel.update(userId, updateData);

    res.json({
      success: true,
      message: 'Profil mis à jour',
      user: utilisateurMisAJour
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.updateMyPassword = async (req, res) => {
  try {
    const { motDePasseActuel, nouveauMotDePasse } = req.body;
    const userId = req.user.id;

    // Récupérer l'utilisateur actuel avec le hash du mot de passe
    const utilisateur = await UtilisateurModel.findById(userId, true);
    if (!utilisateur) {
      throw new ApiError('Utilisateur non trouvé', 404);
    }

    // Vérifier le mot de passe actuel
    const motDePasseValide = await UtilisateurModel.verifierMotDePasse(
      motDePasseActuel,
      utilisateur.mot_de_passe
    );
    if (!motDePasseValide) {
      throw new ApiError('Mot de passe actuel incorrect', 401);
    }

    // Hacher et mettre à jour le nouveau mot de passe
    const hashedPassword = await bcrypt.hash(nouveauMotDePasse, 12);
    await UtilisateurModel.updatePassword(userId, hashedPassword);

    res.json({
      success: true,
      message: 'Mot de passe mis à jour'
    });
  } catch (error) {
    handleError(res, error);
  }
};
