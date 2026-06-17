// controllers/reservationController.js
const crypto = require('crypto');
const ReservationModel = require('../models/Reservation');
const SalleModel = require('../models/Salle');
const UtilisateurModel = require('../models/Utilisateur');
const { ApiError, handleError } = require('../utils/errorHandler');
const creneauService = require('../services/creneauService');
const notificationService = require('../services/notificationService');
const smsService = require('../services/smsService');
const auditService = require('../services/auditService');
const AuditLogModel = require('../models/AuditLog');
const exportService = require('../services/exportService');
const { genererDatesRecurrentes } = require('../utils/recurrenceUtils');

exports.getAll = async (req, res) => {
  try {
    const filters = {};

    // Visibilité : un utilisateur doit aussi voir les réservations des autres sur son calendrier.
    // Donc on ne filtre plus sur utilisateur_id.

    // Appliquer les filtres optionnels

    if (req.query.statut) filters.statut = req.query.statut;
    if (req.query.date) filters.date = req.query.date;
    if (req.query.date_debut) filters.dateDebut = req.query.date_debut;
    if (req.query.date_fin) filters.dateFin = req.query.date_fin;
    if (req.query.salle_id) filters.salleId = parseInt(req.query.salle_id);
    if (req.query.page) filters.page = parseInt(req.query.page);
    if (req.query.limit) filters.limit = parseInt(req.query.limit);

    const result = await ReservationModel.findAll(filters);

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.create = async (req, res) => {
  try {
    const { salle_id, date, heure_debut, heure_fin, objet, nb_participants, equipements } = req.body;

    // Vérifier que la salle existe
    const salle = await SalleModel.findById(salle_id);
    if (!salle) {
      throw new ApiError('Salle non trouvée', 404);
    }

    // Valider les paramètres
    const validation = creneauService.validerParametresReservation({
      date,
      heureDeb: heure_debut,
      heureFin: heure_fin,
      nbParticipants: nb_participants,
      capaciteSalle: salle.capacite
    });

    if (!validation.valid) {
      throw new ApiError(validation.error, 400);
    }

    // Vérifier la disponibilité
    const disponibilite = await creneauService.verifierDisponibilite(
      salle_id,
      date,
      heure_debut,
      heure_fin
    );

    if (!disponibilite.disponible) {
      res.status(409).json({
        success: false,
        message: disponibilite.conflit.message,
        type: 'CONFLICT',
        conflit: disponibilite.conflit
      });
      return;
    }

    // Créer la réservation
    const reservation = await ReservationModel.creer({
      utilisateurId: req.user.id,
      salleId: salle_id,
      date,
      heureDebut: heure_debut,
      heureFin: heure_fin,
      objet,
      nbParticipants: nb_participants,
      equipements: equipements || []
    });

    // Envoyer notification (fire-and-forget)
    const utilisateur = await UtilisateurModel.findById(req.user.id);
    const admins = await UtilisateurModel.findAllAdmins();

    try {
      for (const admin of admins) {
        // Ne pas bloquer la réponse HTTP
        notificationService
          .notifierNouvelleReservation(admin, reservation, utilisateur, salle)
          .catch((e) => console.error('Notification admin (async) failed:', e));
      }
    } catch (e) {
      // Ne pas bloquer la réponse HTTP
      console.error('Notification admin setup failed:', e);
    }

    auditService.enregistrer({
      utilisateurId: req.user.id,
      action: 'creation',
      entite: 'reservation',
      entiteId: reservation.id,
      details: { salle_id, date, heure_debut, heure_fin }
    });

    res.status(201).json({
      success: true,
      message: 'Réservation créée',
      reservation
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.creerRecurrentes = async (req, res) => {
  try {
    const {
      salle_id, date, heure_debut, heure_fin, objet, nb_participants, equipements, recurrence
    } = req.body;

    if (!recurrence || !recurrence.type || !recurrence.occurrences) {
      throw new ApiError('Paramètres de récurrence manquants (type, occurrences)', 400);
    }

    const salle = await SalleModel.findById(salle_id);
    if (!salle) {
      throw new ApiError('Salle non trouvée', 404);
    }

    let dates;
    try {
      dates = genererDatesRecurrentes(date, recurrence.type, recurrence.occurrences);
    } catch (e) {
      throw new ApiError(e.message, 400);
    }

    const recurrenceId = crypto.randomUUID();
    const creees = [];
    const conflits = [];

    for (const d of dates) {
      const validation = creneauService.validerParametresReservation({
        date: d,
        heureDeb: heure_debut,
        heureFin: heure_fin,
        nbParticipants: nb_participants,
        capaciteSalle: salle.capacite
      });
      if (!validation.valid) {
        conflits.push({ date: d, raison: validation.error });
        continue;
      }

      const disponibilite = await creneauService.verifierDisponibilite(salle_id, d, heure_debut, heure_fin);
      if (!disponibilite.disponible) {
        conflits.push({ date: d, raison: disponibilite.conflit.message });
        continue;
      }

      const reservation = await ReservationModel.creer({
        utilisateurId: req.user.id,
        salleId: salle_id,
        date: d,
        heureDebut: heure_debut,
        heureFin: heure_fin,
        objet,
        nbParticipants: nb_participants,
        equipements: equipements || [],
        recurrenceId
      });
      creees.push(reservation);

      auditService.enregistrer({
        utilisateurId: req.user.id,
        action: 'creation',
        entite: 'reservation',
        entiteId: reservation.id,
        details: { recurrence_id: recurrenceId, date: d }
      });
    }

    if (creees.length === 0) {
      return res.status(409).json({
        success: false,
        message: 'Aucune occurrence n\'a pu être créée (toutes en conflit)',
        type: 'CONFLICT',
        conflits
      });
    }

    // Notifier les administrateurs une seule fois (résumé de la série)
    try {
      const admins = await UtilisateurModel.findAllAdmins();
      const listeDates = creees.map((r) => r.date).join(', ');
      const contenu = `
        <p>Une série de réservations récurrentes a été soumise :</p>
        <div class="info-box">
          <strong>Salle :</strong> ${salle.nom}<br/>
          <strong>Occurrences créées :</strong> ${creees.length}<br/>
          <strong>Dates :</strong> ${listeDates}<br/>
          <strong>Horaires :</strong> ${heure_debut} - ${heure_fin}<br/>
          <strong>Objet :</strong> ${objet}
        </div>
        <p>Veuillez examiner ces demandes dans votre tableau de bord d'administration.</p>
      `;
      for (const admin of admins) {
        notificationService
          .envoyerEmail({
            cibleEmail: admin.email,
            titre: '📋 Nouvelle série de réservations',
            subject: `[SIGES] Série de ${creees.length} réservations : ${salle.nom}`,
            contenu
          })
          .catch((e) => console.error('Notification série (async) failed:', e));
      }
    } catch (e) {
      console.error('Notification série setup failed:', e);
    }

    res.status(201).json({
      success: true,
      message: `${creees.length} réservation(s) créée(s), ${conflits.length} en conflit`,
      recurrence_id: recurrenceId,
      creees,
      conflits
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.modifier = async (req, res) => {
  try {
    const { id } = req.params;
    const { salle_id, date, heure_debut, heure_fin, objet, nb_participants } = req.body;

    const reservation = await ReservationModel.findById(id);
    if (!reservation) {
      throw new ApiError('Réservation non trouvée', 404);
    }

    // Vérifier propriété (utilisateur ne peut modifier que ses propres réservations)
    if (req.user.role === 'user' && reservation.utilisateur_id !== req.user.id) {
      throw new ApiError('Accès refusé', 403);
    }

    // Seules les réservations en attente peuvent être modifiées
    if (reservation.statut !== 'en_attente') {
      throw new ApiError('Seules les réservations en attente peuvent être modifiées', 400);
    }

    // Déterminer les valeurs effectives (anciennes ou nouvelles)
    const salleId = salle_id !== undefined ? salle_id : reservation.salle_id;
    const dateRes = date !== undefined ? date : reservation.date;
    const heureDeb = heure_debut !== undefined ? heure_debut : reservation.heure_debut;
    const heureFin = heure_fin !== undefined ? heure_fin : reservation.heure_fin;
    const nbPart = nb_participants !== undefined ? nb_participants : reservation.nb_participants;

    // Vérifier que la salle existe
    const salle = await SalleModel.findById(salleId);
    if (!salle) {
      throw new ApiError('Salle non trouvée', 404);
    }

    // Valider les paramètres
    const validation = creneauService.validerParametresReservation({
      date: dateRes,
      heureDeb,
      heureFin,
      nbParticipants: nbPart,
      capaciteSalle: salle.capacite
    });

    if (!validation.valid) {
      throw new ApiError(validation.error, 400);
    }

    // Vérifier la disponibilité (en excluant la réservation actuelle)
    const disponibilite = await creneauService.verifierDisponibilite(
      salleId,
      dateRes,
      heureDeb,
      heureFin,
      parseInt(id)
    );

    if (!disponibilite.disponible) {
      res.status(409).json({
        success: false,
        message: disponibilite.conflit.message,
        type: 'CONFLICT',
        conflit: disponibilite.conflit
      });
      return;
    }

    // Mettre à jour la réservation
    const updateData = {};
    if (salle_id !== undefined) updateData.salle_id = salle_id;
    if (date !== undefined) updateData.date = date;
    if (heure_debut !== undefined) updateData.heure_debut = heure_debut;
    if (heure_fin !== undefined) updateData.heure_fin = heure_fin;
    if (objet !== undefined) updateData.objet = objet;
    if (nb_participants !== undefined) updateData.nb_participants = nb_participants;

    const reservationMaj = await ReservationModel.update(id, updateData);

    auditService.enregistrer({
      utilisateurId: req.user.id,
      action: 'modification',
      entite: 'reservation',
      entiteId: parseInt(id),
      details: { changements: updateData }
    });

    res.json({
      success: true,
      message: 'Réservation modifiée',
      reservation: reservationMaj
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.valider = async (req, res) => {
  try {
    const { id } = req.params;

    const reservation = await ReservationModel.findById(id);
    if (!reservation) {
      throw new ApiError('Réservation non trouvée', 404);
    }

    if (reservation.statut !== 'en_attente') {
      throw new ApiError('Seules les réservations en attente peuvent être validées', 400);
    }

    // Mettre à jour le statut
    const reservationMaj = await ReservationModel.updateStatut(id, 'validee');

    // Envoyer notification à l'utilisateur
    const utilisateur = await UtilisateurModel.findById(reservation.utilisateur_id);
    const salle = await SalleModel.findById(reservation.salle_id);
    
    notificationService
      .notifierValidationReservation(utilisateur, reservationMaj, salle)
      .catch((e) => console.error('Email validation (fire-and-forget) failed:', e));

    // Envoyer SMS à l'utilisateur si numéro de téléphone disponible
    smsService
      .notifierReservationValidee(utilisateur, reservationMaj, salle)
      .catch((e) => console.error('SMS validation (fire-and-forget) failed:', e));

    auditService.enregistrer({
      utilisateurId: req.user.id,
      action: 'validation',
      entite: 'reservation',
      entiteId: parseInt(id)
    });

    res.json({
      success: true,
      message: 'Réservation validée',
      reservation: reservationMaj
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.refuser = async (req, res) => {
  try {
    const { id } = req.params;
    const { motif_refus } = req.body;

    if (!motif_refus || motif_refus.length < 10) {
      throw new ApiError('Le motif de refus doit contenir au minimum 10 caractères', 400);
    }

    const reservation = await ReservationModel.findById(id);
    if (!reservation) {
      throw new ApiError('Réservation non trouvée', 404);
    }

    if (reservation.statut !== 'en_attente') {
      throw new ApiError('Seules les réservations en attente peuvent être refusées', 400);
    }

    // Mettre à jour le statut
    const reservationMaj = await ReservationModel.updateStatut(id, 'refusee', motif_refus);

    // Envoyer notification à l'utilisateur
    const utilisateur = await UtilisateurModel.findById(reservation.utilisateur_id);
    const salle = await SalleModel.findById(reservation.salle_id);
    
    notificationService
      .notifierRefusReservation(utilisateur, reservationMaj, salle, motif_refus)
      .catch((e) => console.error('Email refus (fire-and-forget) failed:', e));

    // Envoyer SMS à l'utilisateur si numéro de téléphone disponible
    smsService
      .notifierReservationRejetee(utilisateur, reservationMaj, salle, motif_refus)
      .catch((e) => console.error('SMS refus (fire-and-forget) failed:', e));

    auditService.enregistrer({
      utilisateurId: req.user.id,
      action: 'refus',
      entite: 'reservation',
      entiteId: parseInt(id),
      details: { motif: motif_refus }
    });

    res.json({
      success: true,
      message: 'Réservation refusée',
      reservation: reservationMaj
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.exporter = async (req, res) => {
  try {
    const { format } = req.params;

    // Mêmes filtres que getAll (sans pagination)
    const filters = {};
    if (req.query.statut) filters.statut = req.query.statut;
    if (req.query.date) filters.date = req.query.date;
    if (req.query.date_debut) filters.dateDebut = req.query.date_debut;
    if (req.query.date_fin) filters.dateFin = req.query.date_fin;
    if (req.query.salle_id) filters.salleId = parseInt(req.query.salle_id);

    const reservations = await ReservationModel.findForExport(filters);
    const dateStr = new Date().toISOString().slice(0, 10);

    if (format === 'excel') {
      const buffer = await exportService.genererExcel(reservations);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="reservations-${dateStr}.xlsx"`);
      return res.send(buffer);
    }

    if (format === 'pdf') {
      const buffer = await exportService.genererPdf(reservations);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="reservations-${dateStr}.pdf"`);
      return res.send(buffer);
    }

    throw new ApiError('Format d\'export non supporté (excel ou pdf)', 400);
  } catch (error) {
    handleError(res, error);
  }
};

exports.getAudit = async (req, res) => {
  try {
    const { id } = req.params;
    const entries = await AuditLogModel.findAll({
      entite: 'reservation',
      entiteId: parseInt(id)
    });

    res.json({
      success: true,
      data: entries
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.annulerParAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { motif_annulation } = req.body;

    if (!motif_annulation || motif_annulation.length < 10) {
      throw new ApiError('Le motif d\'annulation doit contenir au minimum 10 caractères', 400);
    }

    const reservation = await ReservationModel.findById(id);
    if (!reservation) {
      throw new ApiError('Réservation non trouvée', 404);
    }

    // Seules les réservations en attente ou validées peuvent être annulées
    if (!['en_attente', 'validee'].includes(reservation.statut)) {
      throw new ApiError('Seules les réservations en attente ou validées peuvent être annulées', 400);
    }

    // Soft-cancel : on conserve la réservation avec le statut 'annulee' (audit)
    const reservationMaj = await ReservationModel.updateStatut(id, 'annulee', motif_annulation);

    // Notifier l'utilisateur (fire-and-forget)
    const utilisateur = await UtilisateurModel.findById(reservation.utilisateur_id);
    const salle = await SalleModel.findById(reservation.salle_id);

    notificationService
      .notifierAnnulationReservation(utilisateur, reservationMaj, salle, motif_annulation)
      .catch((e) => console.error('Email annulation (fire-and-forget) failed:', e));

    smsService
      .notifierReservationAnnulee(utilisateur, reservationMaj, salle, motif_annulation)
      .catch((e) => console.error('SMS annulation (fire-and-forget) failed:', e));

    auditService.enregistrer({
      utilisateurId: req.user.id,
      action: 'annulation',
      entite: 'reservation',
      entiteId: parseInt(id),
      details: { motif: motif_annulation, statut_precedent: reservation.statut }
    });

    res.json({
      success: true,
      message: 'Réservation annulée',
      reservation: reservationMaj
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.supprimer = async (req, res) => {
  try {
    const { id } = req.params;

    const reservation = await ReservationModel.findById(id);
    if (!reservation) {
      throw new ApiError('Réservation non trouvée', 404);
    }

    // Vérifier propriété (utilisateur ne peut supprimer que ses propres réservations)
    if (req.user.role === 'user' && reservation.utilisateur_id !== req.user.id) {
      throw new ApiError('Accès refusé', 403);
    }

    // Impossible d'annuler une réservation validée
    if (reservation.statut === 'validee') {
      throw new ApiError('Impossible d\'annuler une réservation validée', 403);
    }

    const result = await ReservationModel.delete(id);
    if (!result) {
      throw new ApiError('Réservation non trouvée', 404);
    }

    auditService.enregistrer({
      utilisateurId: req.user.id,
      action: 'suppression',
      entite: 'reservation',
      entiteId: parseInt(id),
      details: { statut: reservation.statut }
    });

    res.json({
      success: true,
      message: 'Réservation annulée'
    });
  } catch (error) {
    handleError(res, error);
  }
};
