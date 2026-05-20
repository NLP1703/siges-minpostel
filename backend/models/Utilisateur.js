// models/Utilisateur.js
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const otpService = require('../services/otpService');

class UtilisateurModel {
  /**
   * Crée un nouvel utilisateur (non confirmé par défaut)
   */
  async creer(utilisateurData) {
    const { nom, prenom, email, telephone, motDePasse } = utilisateurData;
    
    // Hacher le mot de passe
    const salt = await bcrypt.genSalt(12);
    const motDePasseHash = await bcrypt.hash(motDePasse, salt);

    // Générer le code OTP
    const codeOtp = otpService.generateCode();
    const codeOtpHash = otpService.hashCode(codeOtp);
    const codeOtpExpiry = new Date(Date.now() + otpService.CODE_EXPIRY);

    const query = `
      INSERT INTO utilisateurs (nom, prenom, email, telephone, mot_de_passe, otp_code, otp_expiry, confirme)
      VALUES (?, ?, ?, ?, ?, ?, ?, FALSE)
    `;

    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(query, [
        nom,
        prenom,
        email,
        telephone || null,
        motDePasseHash,
        codeOtpHash,
        codeOtpExpiry
      ]);
      
      // Envoyer l'email OTP à tous les utilisateurs
      try {
        await otpService.sendOtpByEmail(email, codeOtp, nom, prenom);
      } catch (emailError) {
        console.error('Erreur envoi email OTP:', emailError);
        // On continue quand même car l'utilisateur est créé
      }

      return {
        id: result.insertId,
        nom,
        prenom,
        email,
        telephone: telephone || null,
        role: 'user',
        actif: true,
        confirme: false,
        created_at: new Date()
      };
    } finally {
      connection.release();
    }
  }

  /**
   * Récupère un utilisateur par email
   */
  async findByEmail(email) {
    const query = `SELECT id, nom, prenom, email, telephone, role, actif, confirme, mot_de_passe, created_at, updated_at FROM utilisateurs WHERE email = ? AND actif = TRUE LIMIT 1`;
    
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(query, [email]);
      return rows.length ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Récupère un utilisateur par ID
   */
  async findById(id, includePassword = false) {
    const fields = includePassword
      ? 'id, nom, prenom, email, telephone, role, actif, confirme, mot_de_passe, created_at, updated_at'
      : 'id, nom, prenom, email, telephone, role, actif, confirme, created_at, updated_at';
    const query = `SELECT ${fields} FROM utilisateurs WHERE id = ?`;
    
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(query, [id]);
      return rows.length ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Vérifie le mot de passe
   */
  async verifierMotDePasse(motDePasseEntré, motDePasseHash) {
    return await bcrypt.compare(motDePasseEntré, motDePasseHash);
  }

  /**
   * Récupère tous les administrateurs (pour notifications)
   */
  async findAllAdmins() {
    const query = `SELECT id, nom, prenom, email FROM utilisateurs WHERE role = 'admin' AND actif = TRUE`;
    
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(query);
      return rows;
    } finally {
      connection.release();
    }
  }

  /**
   * Récupère tous les utilisateurs avec filtres et pagination
   */
  async findAll(filters = {}) {
    let query = `
      SELECT id, nom, prenom, email, role, actif, created_at, updated_at
      FROM utilisateurs
      WHERE 1=1
    `;
    const params = [];

    if (filters.role) {
      query += ' AND role = ?';
      params.push(filters.role);
    }

    if (filters.actif !== undefined) {
      query += ' AND actif = ?';
      params.push(filters.actif);
    }

    query += ' ORDER BY created_at DESC';

    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);

      if (filters.page) {
        const offset = (filters.page - 1) * filters.limit;
        query += ' OFFSET ?';
        params.push(offset);
      }
    }

    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(query, params);
      return rows;
    } finally {
      connection.release();
    }
  }

  /**
   * Met à jour un utilisateur
   */
  async update(id, updateData) {
    const fields = [];
    const params = [];

    if (updateData.nom !== undefined) {
      fields.push('nom = ?');
      params.push(updateData.nom);
    }
    if (updateData.prenom !== undefined) {
      fields.push('prenom = ?');
      params.push(updateData.prenom);
    }
    if (updateData.email !== undefined) {
      fields.push('email = ?');
      params.push(updateData.email);
    }
    if (updateData.telephone !== undefined) {
      fields.push('telephone = ?');
      params.push(updateData.telephone);
    }
    if (updateData.role !== undefined) {
      fields.push('role = ?');
      params.push(updateData.role);
    }
    if (updateData.actif !== undefined) {
      fields.push('actif = ?');
      params.push(updateData.actif);
    }

    if (fields.length === 0) {
      throw new Error('Aucune donnée à mettre à jour');
    }

    const query = `
      UPDATE utilisateurs
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    params.push(id);

    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(query, params);
      
      if (result.affectedRows === 0) {
        return null;
      }

      // Récupérer l'utilisateur mis à jour
      return await this.findById(id);
    } finally {
      connection.release();
    }
  }

  /**
   * Met à jour le mot de passe d'un utilisateur
   */
  async updatePassword(id, hashedPassword) {
    const query = `
      UPDATE utilisateurs
      SET mot_de_passe = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;

    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(query, [hashedPassword, id]);
      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }

  /**
   * Supprime un utilisateur
   */
  async delete(id) {
    const query = `DELETE FROM utilisateurs WHERE id = ?`;

    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(query, [id]);
      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }

  /**
   * Vérifie le code OTP d'un utilisateur
   */
  async verifyOtp(email, code) {
    const query = `
      SELECT id, nom, prenom, email, otp_code, otp_expiry, confirme
      FROM utilisateurs 
      WHERE email = ? AND actif = TRUE
      LIMIT 1
    `;
    
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(query, [email]);
      
      if (rows.length === 0) {
        return { valid: false, message: 'Utilisateur non trouvé' };
      }

      const utilisateur = rows[0];

      // Vérifier si déjà confirmé
      if (utilisateur.confirme) {
        return { valid: false, message: 'Compte déjà confirmé' };
      }

      // Vérifier si le code OTP a expiré
      if (new Date(utilisateur.otp_expiry) < new Date()) {
        return { valid: false, message: 'Code expiré', expired: true };
      }

      // Vérifier le code
      const codeHash = otpService.hashCode(code);
      if (codeHash !== utilisateur.otp_code) {
        return { valid: false, message: 'Code incorrect' };
      }

      // Confirmer le compte
      await connection.execute(
        `UPDATE utilisateurs SET otp_code = NULL, otp_expiry = NULL, confirme = TRUE WHERE id = ?`,
        [utilisateur.id]
      );

      return { 
        valid: true, 
        message: 'Compte confirmé avec succès',
        user: {
          id: utilisateur.id,
          nom: utilisateur.nom,
          prenom: utilisateur.prenom,
          email: utilisateur.email
        }
      };
    } finally {
      connection.release();
    }
  }

  /**
   * Renvoyer un nouveau code OTP
   */
  async resendOtp(email) {
    const query = `SELECT id, nom, prenom, email, confirme FROM utilisateurs WHERE email = ? AND actif = TRUE LIMIT 1`;
    
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(query, [email]);
      
      if (rows.length === 0) {
        throw new Error('Utilisateur non trouvé');
      }

      const utilisateur = rows[0];

      // Vérifier si déjà confirmé
      if (utilisateur.confirme) {
        throw new Error('Compte déjà confirmé');
      }

      // Générer un nouveau code OTP
      const codeOtp = otpService.generateCode();
      const codeOtpHash = otpService.hashCode(codeOtp);
      const codeOtpExpiry = new Date(Date.now() + otpService.CODE_EXPIRY);

      // Mettre à jour le code OTP
      await connection.execute(
        `UPDATE utilisateurs SET otp_code = ?, otp_expiry = ? WHERE id = ?`,
        [codeOtpHash, codeOtpExpiry, utilisateur.id]
      );

      // Envoyer le nouvel email OTP
      try {
        await otpService.sendOtpByEmail(email, codeOtp, utilisateur.nom, utilisateur.prenom);
      } catch (emailError) {
        console.error('Erreur envoi email OTP:', emailError);
        // On continue quand même car le code est mis à jour en base de données
      }

      return { success: true, message: 'Nouveau code envoyé' };
    } finally {
      connection.release();
    }
  }
}

module.exports = new UtilisateurModel();
