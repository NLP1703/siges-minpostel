// services/notificationService.js
const nodemailer = require('nodemailer');
const { formatDateFr, formatHeure, maintenantCameroun } = require('../utils/dateUtils');

class NotificationService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      },
      logger: true,
      debug: true
    });
  }


  /**
   * HTML Template pour les emails
   */
  getHtmlTemplate(contenu, titre) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; border: 1px solid #ddd; }
          .footer { margin-top: 20px; text-align: center; font-size: 12px; color: #666; }
          .btn { display: inline-block; background: #2a5298; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin-top: 15px; }
          .info-box { background: #e8f4f8; padding: 15px; border-left: 4px solid #2a5298; margin: 15px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🏛️ SIGES-MINPOSTEL</h1>
            <p>Gestion des Salles de Réunion</p>
          </div>
          <div class="content">
            <h2>${titre}</h2>
            ${contenu}
          </div>
          <div class="footer">
            <p>© 2024 SIGES-MINPOSTEL - Gestion des Réservations de Salles</p>
            <p>Cette notification a été générée automatiquement. Merci de ne pas répondre.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Envoie une notification de nouvelle réservation à l'admin
   */
  async notifierNouvelleReservation(admin, reservation, utilisateur, salle) {
    try {
      const dateFr = formatDateFr(reservation.date);
      const heureDebut = formatHeure(reservation.heure_debut);
      const heureFin = formatHeure(reservation.heure_fin);

      const contenu = `
        <p>Une nouvelle demande de réservation a été soumise :</p>
        <div class="info-box">
          <strong>De :</strong> ${utilisateur.prenom} ${utilisateur.nom} (${utilisateur.email})<br/>
          <strong>Salle :</strong> ${salle.nom}<br/>
          <strong>Date :</strong> ${dateFr}<br/>
          <strong>Horaires :</strong> ${heureDebut} - ${heureFin} (heure du Cameroun)<br/>
          <strong>Objet :</strong> ${reservation.objet}<br/>
          <strong>Participants :</strong> ${reservation.nb_participants}
        </div>
        <p>Veuillez examiner cette demande dans votre tableau de bord d'administration.</p>
      `;

      await this.transporter.sendMail({
        from: process.env.SMTP_USER,
        to: admin.email,
        subject: `[SIGES] Nouvelle réservation : ${salle.nom} - ${dateFr}`,
        html: this.getHtmlTemplate(contenu, '📋 Nouvelle Demande de Réservation')
      });

      console.log('✅ Email de nouvelle réservation envoyé à', admin.email);
    } catch (error) {
      console.error('❌ Erreur envoi email nouvelle réservation:', error);
      // Ne pas lever l'erreur - l'email est accessoire
    }
  }

  /**
   * Envoie un email à une cible
   */
  async envoyerEmail({ cibleEmail, titre, subject, contenu }) {
    try {
      if (!cibleEmail) return;

      // Debug utile pour diagnostiquer le “envoyé en BD mais pas reçu”
      // (auth, host/port, from, etc.)
      // NOTE: on ne log pas SMTP_PASS
      // eslint-disable-next-line no-console
      console.log('[MAIL] envoyerEmail:', {
        to: cibleEmail,
        subject,
        from: process.env.SMTP_USER,
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        secure: false
      });

      const info = await this.transporter.sendMail({
        from: process.env.SMTP_USER,
        to: cibleEmail,
        subject,
        html: this.getHtmlTemplate(contenu, titre)
      });

      // nodemailer fournit souvent un “messageId” et parfois une réponse serveur
      // eslint-disable-next-line no-console
      console.log('✅ Email envoyé à', cibleEmail, '-', subject, 'messageId=', info?.messageId);

      return info;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('❌ Erreur envoi email:', error);
      // Ne pas bloquer le process
      return null;
    }
  }



  /**
   * Envoie une notification de validation de réservation à l'utilisateur
   */
  async notifierUtilisateur({ utilisateur, admin, action, details = {} }) {

    const { email, prenom, nom } = utilisateur || {};
    if (!email) return;

    // eslint-disable-next-line no-console
    console.log('[MAIL] notifierUtilisateur:', {
      to: email,
      action,
      admin: admin?.email,
      detailsKeys: details ? Object.keys(details) : []
    });

    let titre = '🔔 Notification';
    let subject = '';
    let contenu = '';


    if (action === 'suspension') {
      titre = '⛔ Compte Suspendu';
      subject = `[SIGES] Votre compte a été suspendu`;
      contenu = `
        <p>Votre compte a été suspendu par l'administration.</p>
        <div class="info-box">
          <strong>Nom :</strong> ${prenom || ''} ${nom || ''}<br/>
          <strong>Email :</strong> ${email}<br/>
        </div>
      `;
    } else if (action === 'suppression') {
      titre = '🗑️ Compte Supprimé';
      subject = `[SIGES] Votre compte a été supprimé`;
      contenu = `
        <p>Votre compte a été supprimé par l'administration.</p>
        <div class="info-box">
          <strong>Nom :</strong> ${prenom || ''} ${nom || ''}<br/>
          <strong>Email :</strong> ${email}<br/>
          <strong>Contact admin :</strong> ${admin?.email || ''}
        </div>
      `;
    } else {
      // modification
      titre = '✏️ Compte Modifié';
      subject = `[SIGES] Votre compte a été modifié`;

      const changements = Object.keys(details.changements || {}).length
        ? Object.entries(details.changements)
            .map(([k, v]) => `<strong>${k} :</strong> ${v}
            `)
            .join('<br/>')
        : '<p>Aucune information supplémentaire.</p>';

      contenu = `
        <p>Votre compte a été modifié par l'administration.</p>
        <div class="info-box">
          <strong>Nom :</strong> ${prenom || ''} ${nom || ''}<br/>
          <strong>Email :</strong> ${email}<br/>
          <strong>Changements :</strong><br/>
          ${changements}
        </div>
      `;
    }

    await this.envoyerEmail({
      cibleEmail: email,
      titre,
      subject,
      contenu
    });

  }

  /**
   * Envoie une notification de validation de réservation à l'utilisateur
   */
  async notifierValidationReservation(utilisateur, reservation, salle) {
    try {
      const dateFr = formatDateFr(reservation.date);
      const heureDebut = formatHeure(reservation.heure_debut);
      const heureFin = formatHeure(reservation.heure_fin);
      const validationLe = maintenantCameroun();

      const contenu = `
        <p>Félicitations ! Votre réservation a été approuvée.</p>
        <div class="info-box">
          <strong>Salle :</strong> ${salle.nom}<br/>
          <strong>Date :</strong> ${dateFr}<br/>
          <strong>Horaires :</strong> ${heureDebut} - ${heureFin} (heure du Cameroun)<br/>
          <strong>Objet :</strong> ${reservation.objet}<br/>
          <strong>Participants :</strong> ${reservation.nb_participants}
        </div>
        <p><strong>Statut :</strong> ✅ VALIDÉE</p>
        <p><strong>Validée le :</strong> ${validationLe} (heure du Cameroun)</p>
        <p>Présentez-vous 10 minutes avant l'horaire prévu.</p>
      `;

      await this.transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: utilisateur.email,
        subject: `[SIGES] Réservation validée : ${salle.nom} - ${dateFr}`,
        html: this.getHtmlTemplate(contenu, '✅ Réservation Approuvée')
      });

      console.log('✅ Email de validation envoyé à', utilisateur.email);
    } catch (error) {
      console.error('❌ Erreur envoi email validation:', error);
    }
  }

  /**
   * Envoie une notification de modification/suppression/suspension de salle
   */
  async notifierSalle({ salle, admin, action, details = {} }) {
    if (!salle) return;

    const { nom } = salle;

    let titre = '🔔 Notification';
    let subject = '';
    let contenu = '';

    if (action === 'suppression') {
      titre = '🗑️ Salle Supprimée';
      subject = `[SIGES] Salle supprimée : ${nom}`;
      contenu = `
        <p>La salle <strong>${nom}</strong> a été supprimée par l'administration.</p>
      `;
    } else {
      // modification
      titre = '✏️ Salle Modifiée';
      subject = `[SIGES] Salle modifiée : ${nom}`;

      const changements = Object.keys(details.changements || {}).length
        ? Object.entries(details.changements)
            .map(([k, v]) => `<strong>${k} :</strong> ${v}`)
            .join('<br/>')
        : '<p>Aucune information supplémentaire.</p>';

      contenu = `
        <p>La salle <strong>${nom}</strong> a été modifiée par l'administration.</p>
        <div class="info-box">
          <strong>Changements :</strong><br/>
          ${changements}
        </div>
      `;
    }

    // NB: ici on notifie le(s) email(s) du gestionnaire/propriétaire,
    // mais comme la relation n'est pas dans le modèle actuel,
    // on attend que le contrôleur fournisse la cible via `details.cibleEmails`.
    const cibleEmails = details.cibleEmails;

    if (!Array.isArray(cibleEmails) || cibleEmails.length === 0) return;

    for (const cibleEmail of cibleEmails) {
      await this.envoyerEmail({
        cibleEmail,
        titre,
        subject,
        contenu
      });
    }

  }

  async notifierRefusReservation(utilisateur, reservation, salle, motifRefus) {
    try {
      const dateFr = formatDateFr(reservation.date);
      const heureDebut = formatHeure(reservation.heure_debut);
      const heureFin = formatHeure(reservation.heure_fin);

      const contenu = `
        <p>Nous regrettons de vous informer que votre réservation a été refusée.</p>
        <div class="info-box">
          <strong>Salle :</strong> ${salle.nom}<br/>
          <strong>Date :</strong> ${dateFr}<br/>
          <strong>Horaires :</strong> ${heureDebut} - ${heureFin} (heure du Cameroun)
        </div>
        <p><strong>Motif du refus :</strong></p>
        <div class="info-box" style="border-left-color: #e74c3c;">
          ${motifRefus}
        </div>
        <p>Pour toute question, veuillez contacter l'équipe d'administration.</p>
      `;

      await this.transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: utilisateur.email,
        subject: `[SIGES] Réservation refusée : ${salle.nom} - ${dateFr}`,
        html: this.getHtmlTemplate(contenu, '❌ Réservation Refusée')
      });

      console.log('✅ Email de refus envoyé à', utilisateur.email);
    } catch (error) {
      console.error('❌ Erreur envoi email refus:', error);
    }
  }

  /**
   * Envoie une notification d'annulation de réservation par l'administration
   */
  async notifierAnnulationReservation(utilisateur, reservation, salle, motifAnnulation) {
    try {
      const dateFr = formatDateFr(reservation.date);
      const heureDebut = formatHeure(reservation.heure_debut);
      const heureFin = formatHeure(reservation.heure_fin);

      const contenu = `
        <p>Nous vous informons que votre réservation a été annulée par l'administration.</p>
        <div class="info-box">
          <strong>Salle :</strong> ${salle.nom}<br/>
          <strong>Date :</strong> ${dateFr}<br/>
          <strong>Horaires :</strong> ${heureDebut} - ${heureFin} (heure du Cameroun)
        </div>
        <p><strong>Motif de l'annulation :</strong></p>
        <div class="info-box" style="border-left-color: #e74c3c;">
          ${motifAnnulation}
        </div>
        <p>Pour toute question, veuillez contacter l'équipe d'administration.</p>
      `;

      await this.transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: utilisateur.email,
        subject: `[SIGES] Réservation annulée : ${salle.nom} - ${dateFr}`,
        html: this.getHtmlTemplate(contenu, '⛔ Réservation Annulée')
      });

      console.log('✅ Email d\'annulation envoyé à', utilisateur.email);
    } catch (error) {
      console.error('❌ Erreur envoi email annulation:', error);
    }
  }

  /**
   * Envoie un rappel de réservation (24 h avant la réunion)
   */
  async notifierRappelReservation(utilisateur, reservation, salle) {
    try {
      if (!utilisateur.email) return;

      const dateFr = formatDateFr(reservation.date);
      const heureDebut = formatHeure(reservation.heure_debut);
      const heureFin = formatHeure(reservation.heure_fin);

      const contenu = `
        <p>Petit rappel : vous avez une réunion prévue demain.</p>
        <div class="info-box">
          <strong>Salle :</strong> ${salle.nom}<br/>
          <strong>Date :</strong> ${dateFr}<br/>
          <strong>Horaires :</strong> ${heureDebut} - ${heureFin} (heure du Cameroun)<br/>
          <strong>Objet :</strong> ${reservation.objet}
        </div>
        <p>Présentez-vous 10 minutes avant l'horaire prévu.</p>
      `;

      await this.transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: utilisateur.email,
        subject: `[SIGES] Rappel : réunion demain - ${salle.nom}`,
        html: this.getHtmlTemplate(contenu, '⏰ Rappel de Réservation')
      });

      console.log('✅ Email de rappel envoyé à', utilisateur.email);
    } catch (error) {
      console.error('❌ Erreur envoi email rappel:', error);
    }
  }

  /**
   * Test de connexion SMTP
   */
  async testConnection() {
    try {
      await this.transporter.verify();
      console.log('✅ Configuration SMTP valide');
      return true;
    } catch (error) {
      console.error('❌ Erreur configuration SMTP:', error);
      return false;
    }
  }
}

module.exports = new NotificationService();
