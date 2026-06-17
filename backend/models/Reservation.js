// models/Reservation.js
const pool = require('../config/db');

class ReservationModel {
  /**
   * Crée une nouvelle réservation
   */
  async creer(reservationData) {
    const {
      utilisateurId,
      salleId,
      date,
      heureDebut,
      heureFin,
      objet,
      nbParticipants,
      equipements,
      recurrenceId = null
    } = reservationData;

    const query = `
      INSERT INTO reservations
        (utilisateur_id, salle_id, date, heure_debut, heure_fin, objet, nb_participants, equipements, statut, recurrence_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'en_attente', ?)
    `;

    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(query, [
        utilisateurId,
        salleId,
        date,
        heureDebut,
        heureFin,
        objet,
        nbParticipants,
        JSON.stringify(equipements || []),
        recurrenceId
      ]);

      return {
        id: result.insertId,
        utilisateur_id: utilisateurId,
        salle_id: salleId,
        date,
        heure_debut: heureDebut,
        heure_fin: heureFin,
        objet,
        nb_participants: nbParticipants,
        equipements: equipements || [],
        statut: 'en_attente',
        recurrence_id: recurrenceId,
        created_at: new Date()
      };
    } finally {
      connection.release();
    }
  }

  /**
   * Récupère une réservation par ID (avec jointures)
   */
  async findById(id) {
    const query = `
      SELECT 
        r.*,
        u.nom as utilisateur_nom,
        u.prenom as utilisateur_prenom,
        u.email as utilisateur_email,
        s.nom as salle_nom,
        s.capacite as salle_capacite
      FROM reservations r
      LEFT JOIN utilisateurs u ON r.utilisateur_id = u.id
      LEFT JOIN salles s ON r.salle_id = s.id
      WHERE r.id = ?
    `;

    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(query, [id]);
      return rows.length ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  /**
   * Récupère les réservations avec filtres et pagination
   */
  async findAll(filters = {}) {
    let query = `
      SELECT 
        r.*,
        u.nom as utilisateur_nom,
        u.prenom as utilisateur_prenom,
        u.email as utilisateur_email,
        s.nom as salle_nom
      FROM reservations r
      LEFT JOIN utilisateurs u ON r.utilisateur_id = u.id
      LEFT JOIN salles s ON r.salle_id = s.id
      WHERE 1=1
    `;

    const params = [];

    if (filters.utilisateurId) {
      query += ` AND r.utilisateur_id = ?`;
      params.push(filters.utilisateurId);
    }

    if (filters.salleId) {
      query += ` AND r.salle_id = ?`;
      params.push(filters.salleId);
    }

    if (filters.statut) {
      query += ` AND r.statut = ?`;
      params.push(filters.statut);
    }

    if (filters.date) {
      query += ` AND r.date = ?`;
      params.push(filters.date);
    }

    // Filter by date range
    if (filters.dateDebut && filters.dateFin) {
      query += ` AND r.date >= ? AND r.date <= ?`;
      params.push(filters.dateDebut, filters.dateFin);
    } else if (filters.dateDebut) {
      query += ` AND r.date >= ?`;
      params.push(filters.dateDebut);
    } else if (filters.dateFin) {
      query += ` AND r.date <= ?`;
      params.push(filters.dateFin);
    }

    query += ` ORDER BY r.date DESC, r.heure_debut ASC`;

    // Pagination
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const offset = (page - 1) * limit;

    query += ` LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(query, params);

      // Récupérer le total
      let countQuery = `
        SELECT COUNT(*) as total FROM reservations r
        WHERE 1=1
      `;
      const countParams = [];

      if (filters.utilisateurId) {
        countQuery += ` AND r.utilisateur_id = ?`;
        countParams.push(filters.utilisateurId);
      }
      if (filters.salleId) {
        countQuery += ` AND r.salle_id = ?`;
        countParams.push(filters.salleId);
      }
      if (filters.statut) {
        countQuery += ` AND r.statut = ?`;
        countParams.push(filters.statut);
      }
      if (filters.date) {
        countQuery += ` AND r.date = ?`;
        countParams.push(filters.date);
      }
      if (filters.dateDebut && filters.dateFin) {
        countQuery += ` AND r.date >= ? AND r.date <= ?`;
        countParams.push(filters.dateDebut, filters.dateFin);
      } else if (filters.dateDebut) {
        countQuery += ` AND r.date >= ?`;
        countParams.push(filters.dateDebut);
      } else if (filters.dateFin) {
        countQuery += ` AND r.date <= ?`;
        countParams.push(filters.dateFin);
      }

      const [countRows] = await connection.execute(countQuery, countParams);
      const total = countRows[0].total;
      const totalPages = Math.ceil(total / limit);

      return {
        data: rows,
        total,
        page,
        limit,
        totalPages
      };
    } finally {
      connection.release();
    }
  }

  /**
   * Récupère les réservations correspondant aux filtres, SANS pagination.
   * Utilisé pour les exports (PDF / Excel).
   * @param {Object} filters Mêmes filtres que findAll (hors page/limit)
   */
  async findForExport(filters = {}) {
    let query = `
      SELECT
        r.id, r.date, r.heure_debut, r.heure_fin, r.objet, r.nb_participants, r.statut,
        u.nom as utilisateur_nom,
        u.prenom as utilisateur_prenom,
        u.email as utilisateur_email,
        s.nom as salle_nom
      FROM reservations r
      LEFT JOIN utilisateurs u ON r.utilisateur_id = u.id
      LEFT JOIN salles s ON r.salle_id = s.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.utilisateurId) {
      query += ` AND r.utilisateur_id = ?`;
      params.push(filters.utilisateurId);
    }
    if (filters.salleId) {
      query += ` AND r.salle_id = ?`;
      params.push(filters.salleId);
    }
    if (filters.statut) {
      query += ` AND r.statut = ?`;
      params.push(filters.statut);
    }
    if (filters.date) {
      query += ` AND r.date = ?`;
      params.push(filters.date);
    }
    if (filters.dateDebut && filters.dateFin) {
      query += ` AND r.date >= ? AND r.date <= ?`;
      params.push(filters.dateDebut, filters.dateFin);
    } else if (filters.dateDebut) {
      query += ` AND r.date >= ?`;
      params.push(filters.dateDebut);
    } else if (filters.dateFin) {
      query += ` AND r.date <= ?`;
      params.push(filters.dateFin);
    }

    query += ` ORDER BY r.date DESC, r.heure_debut ASC`;

    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(query, params);
      return rows;
    } finally {
      connection.release();
    }
  }

  /**
   * Récupère les réservations validées d'une date donnée, avec les coordonnées
   * de l'utilisateur (email + téléphone) pour l'envoi des rappels.
   * @param {string} date Format "YYYY-MM-DD"
   */
  async findForRappel(date) {
    const query = `
      SELECT
        r.id, r.date, r.heure_debut, r.heure_fin, r.objet, r.nb_participants,
        u.nom as utilisateur_nom,
        u.prenom as utilisateur_prenom,
        u.email,
        u.telephone,
        s.nom as salle_nom
      FROM reservations r
      JOIN utilisateurs u ON r.utilisateur_id = u.id
      JOIN salles s ON r.salle_id = s.id
      WHERE r.date = ? AND r.statut = 'validee'
      ORDER BY r.heure_debut ASC
    `;

    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(query, [date]);
      return rows;
    } finally {
      connection.release();
    }
  }

  /**
   * Met à jour une réservation (champs modifiables)
   */
  async update(id, reservationData) {
    const fields = [];
    const params = [];

    if (reservationData.salle_id !== undefined) {
      fields.push('salle_id = ?');
      params.push(reservationData.salle_id);
    }
    if (reservationData.date !== undefined) {
      fields.push('date = ?');
      params.push(reservationData.date);
    }
    if (reservationData.heure_debut !== undefined) {
      fields.push('heure_debut = ?');
      params.push(reservationData.heure_debut);
    }
    if (reservationData.heure_fin !== undefined) {
      fields.push('heure_fin = ?');
      params.push(reservationData.heure_fin);
    }
    if (reservationData.objet !== undefined) {
      fields.push('objet = ?');
      params.push(reservationData.objet);
    }
    if (reservationData.nb_participants !== undefined) {
      fields.push('nb_participants = ?');
      params.push(reservationData.nb_participants);
    }

    if (fields.length === 0) {
      throw new Error('Aucune donnée à mettre à jour');
    }

    const query = `
      UPDATE reservations
      SET ${fields.join(', ')}, updated_at = NOW()
      WHERE id = ?
    `;
    params.push(id);

    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(query, params);
      if (result.affectedRows === 0) return null;
      return this.findById(id);
    } finally {
      connection.release();
    }
  }

  /**
   * Change le statut d'une réservation
   * Le motif est écrit dans la colonne correspondant au statut :
   * 'refusee' -> motif_refus, 'annulee' -> motif_annulation
   */
  async updateStatut(id, nouveauStatut, motif = null) {
    let query = `UPDATE reservations SET statut = ?, updated_at = NOW()`;
    const params = [nouveauStatut];

    if (motif) {
      const colonneMotif = nouveauStatut === 'annulee' ? 'motif_annulation' : 'motif_refus';
      query += `, ${colonneMotif} = ?`;
      params.push(motif);
    }

    query += ` WHERE id = ?`;
    params.push(id);

    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(query, params);
      if (result.affectedRows === 0) return null;
      return this.findById(id);
    } finally {
      connection.release();
    }
  }

  /**
   * Supprime une réservation
   */
  async delete(id) {
    const query = `DELETE FROM reservations WHERE id = ?`;

    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(query, [id]);
      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }
}

module.exports = new ReservationModel();

