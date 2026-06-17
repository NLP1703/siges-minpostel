// models/AuditLog.js
const pool = require('../config/db');

class AuditLogModel {
  /**
   * Enregistre une entrée dans le journal d'audit.
   * @param {Object} entry
   * @param {number|null} entry.utilisateurId Auteur de l'action
   * @param {string} entry.action creation|modification|validation|refus|annulation|suppression
   * @param {string} entry.entite Type d'entité concernée (ex. 'reservation')
   * @param {number|null} entry.entiteId Identifiant de l'entité concernée
   * @param {Object|null} entry.details Contexte additionnel (motif, changements...)
   * @returns {Promise<number>} ID de l'entrée créée
   */
  async creer({ utilisateurId = null, action, entite, entiteId = null, details = null }) {
    const query = `
      INSERT INTO audit_log (utilisateur_id, action, entite, entite_id, details)
      VALUES (?, ?, ?, ?, ?)
    `;

    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(query, [
        utilisateurId,
        action,
        entite,
        entiteId,
        details ? JSON.stringify(details) : null
      ]);
      return result.insertId;
    } finally {
      connection.release();
    }
  }

  /**
   * Récupère les entrées d'audit (filtrables par entité), les plus récentes d'abord.
   * @param {Object} filters
   * @param {string} [filters.entite]
   * @param {number} [filters.entiteId]
   * @param {number} [filters.limit=100]
   */
  async findAll(filters = {}) {
    let query = `
      SELECT
        a.*,
        u.nom as auteur_nom,
        u.prenom as auteur_prenom,
        u.email as auteur_email
      FROM audit_log a
      LEFT JOIN utilisateurs u ON a.utilisateur_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.entite) {
      query += ` AND a.entite = ?`;
      params.push(filters.entite);
    }
    if (filters.entiteId) {
      query += ` AND a.entite_id = ?`;
      params.push(filters.entiteId);
    }

    query += ` ORDER BY a.created_at DESC LIMIT ?`;
    params.push(filters.limit || 100);

    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(query, params);
      return rows;
    } finally {
      connection.release();
    }
  }
}

module.exports = new AuditLogModel();
