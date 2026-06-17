-- Migration : annulation par l'administrateur
-- Ajoute le statut 'annulee' et la colonne motif_annulation à la table reservations.
-- À exécuter sur les bases existantes (les nouvelles installations utilisent init-db.sql).

ALTER TABLE reservations
  MODIFY COLUMN statut ENUM('en_attente', 'validee', 'refusee', 'annulee') DEFAULT 'en_attente';

ALTER TABLE reservations
  ADD COLUMN motif_annulation TEXT AFTER motif_refus;
