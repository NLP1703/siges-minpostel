-- Migration : journal d'audit
-- Crée la table audit_log pour tracer les actions sensibles.
-- À exécuter sur les bases existantes (les nouvelles installations utilisent init-db.sql).

CREATE TABLE IF NOT EXISTS audit_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  utilisateur_id INT,
  action VARCHAR(50) NOT NULL,
  entite VARCHAR(50) NOT NULL,
  entite_id INT,
  details JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE SET NULL,
  INDEX idx_entite (entite, entite_id),
  INDEX idx_auteur (utilisateur_id),
  INDEX idx_action (action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
