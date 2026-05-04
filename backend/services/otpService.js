// services/otpService.js
const nodemailer = require('nodemailer');
const crypto = require('crypto');

class OtpService {
  constructor() {
    // Configurer le transporteur Nodemailer avec gestion des erreurs
    try {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_PORT == 465, // true pour port 465, false pour autres
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      
      // Vérifier que les credentials existent
      if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.warn('⚠️  ATTENTION: Variables SMTP non configurées. Les emails OTP ne seront pas envoyés.');
        console.warn('   Configurez SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS dans le fichier .env');
      }
    } catch (error) {
      console.error('Erreur configuration SMTP:', error);
    }
    
    // Configuration OTP
    this.CODE_LENGTH = 6;
    this.CODE_EXPIRY = 15 * 60 * 1000; // 15 minutes en millisecondes
  }

  /**
   * Génère un code OTP aléatoire
   */
  generateCode() {
    // Génère un code numérique de 6 chiffres
    const code = crypto.randomInt(100000, 999999).toString();
    return code;
  }

  /**
   * Hash le code pour stockage sécurisé en base
   */
  hashCode(code) {
    return crypto.createHash('sha256').update(code).digest('hex');
  }

  /**
   * Envoie le code OTP par email
   */
  async sendOtpByEmail(email, code, nom, prenom) {
    // Vérifier que le transporter est configuré
    if (!this.transporter) {
      console.warn('Transporter SMTP non disponible');
      return false;
    }

    const mailOptions = {
      from: `"SIGES-MINPOSTEL" <${process.env.SMTP_USER}>`,
      to: email,
      subject: '🔐 Code de confirmation - SIGES-MINPOSTEL',
      html: this.getOtpEmailTemplate(code, nom, prenom)
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('✓ Email OTP envoyé avec succès:', info.messageId);
      return true;
    } catch (error) {
      console.error('✗ Erreur envoi email OTP:', error.message);
      throw error;
    }
  }

  /**
   * Template HTML pour l'email OTP
   */
  getOtpEmailTemplate(code, nom, prenom) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #333; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 0 auto; }
          .header { background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-left: 1px solid #ddd; border-right: 1px solid #ddd; }
          .footer { background: #f0f0f0; padding: 20px; text-align: center; font-size: 12px; color: #666; border-radius: 0 0 10px 10px; }
          .code-box { 
            background: white; 
            border: 2px solid #2a5298; 
            border-radius: 10px; 
            padding: 20px; 
            text-align: center; 
            margin: 20px 0;
          }
          .code { 
            font-size: 36px; 
            font-weight: bold; 
            color: #2a5298; 
            letter-spacing: 8px;
          }
          .warning { 
            background: #fff3cd; 
            padding: 10px; 
            border-radius: 5px; 
            font-size: 13px; 
            color: #856404;
            margin-top: 15px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🏛️ SIGES-MINPOSTEL</h1>
            <p>Confirmation de votre compte</p>
          </div>
          <div class="content">
            <h2>Bonjour ${prenom} ${nom},</h2>
            <p>Merci de vous être inscrit sur la plateforme SIGES-MINPOSTEL.</p>
            <p>Pour confirmer votre inscription, veuillez utiliser le code de confirmation ci-dessous :</p>
            
            <div class="code-box">
              <div class="code">${code}</div>
              <p style="margin: 10px 0 0 0; color: #666; font-size: 14px;">Ce code expire dans 15 minutes</p>
            </div>
            
            <div class="warning">
              ⚠️ <strong>Important :</strong> Ne partagez jamais ce code avec quelqu'un. Notre équipe ne vous demandera jamais ce code.
            </div>
          </div>
          <div class="footer">
            <p>© 2024 SIGES-MINPOSTEL - Gestion des Réservations de Salles</p>
            <p>Cet email a été envoyé automatiquement. Merci de ne pas y répondre.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}

module.exports = new OtpService();