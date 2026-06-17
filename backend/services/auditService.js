// services/auditService.js
/**
 * Service d'audit : enregistre les actions sensibles sans jamais bloquer
 * ni faire échouer la requête principale (fire-and-forget sûr).
 */
const AuditLogModel = require('../models/AuditLog');

class AuditService {
  /**
   * Enregistre une action dans le journal d'audit.
   * Toute erreur est capturée et loggée, jamais propagée.
   * @param {Object} entry Voir AuditLogModel.creer
   */
  async enregistrer(entry) {
    try {
      await AuditLogModel.creer(entry);
    } catch (error) {
      console.error('❌ Audit log (non bloquant) a échoué:', error);
    }
  }
}

module.exports = new AuditService();
