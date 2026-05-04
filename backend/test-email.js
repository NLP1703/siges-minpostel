// test-email.js - Script de test pour vérifier l'envoi d'emails
require('dotenv').config();
const otpService = require('./services/otpService');

async function testEmail() {
  try {
    console.log('🧪 Test d\'envoi d\'email OTP...');
    console.log('📧 Configuration SMTP actuelle:');
    console.log('   Host:', process.env.SMTP_HOST);
    console.log('   Port:', process.env.SMTP_PORT);
    console.log('   User:', process.env.SMTP_USER ? 'Configuré' : 'Non configuré');
    console.log('   Pass:', process.env.SMTP_PASS ? 'Configuré' : 'Non configuré');

    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log('❌ Variables SMTP non configurées dans le .env');
      console.log('   Modifiez le fichier .env avec vos vraies credentials Gmail');
      return;
    }

    // Générer un code de test
    const testCode = otpService.generateCode();
    console.log('🔐 Code de test généré:', testCode);

    // Tester l'envoi (remplacez par votre email réel)
    const success = await otpService.sendOtpByEmail(
      process.env.SMTP_USER, // Envoyer à l'adresse Gmail configurée
      testCode,
      'Test',
      'Utilisateur'
    );

    if (success) {
      console.log('✅ Email envoyé avec succès !');
      console.log('📬 Vérifiez votre boîte mail Gmail pour le code:', testCode);
    } else {
      console.log('❌ Échec de l\'envoi d\'email');
    }
  } catch (error) {
    console.error('❌ Erreur lors du test:', error.message);
    console.log('💡 Conseils:');
    console.log('   - Vérifiez que votre App Password Gmail est correct');
    console.log('   - Assurez-vous que la vérification en 2 étapes est activée');
    console.log('   - Vérifiez que le port 587 n\'est pas bloqué par votre firewall');
  }
}

// Exécuter le test
testEmail();