-- Migration : réservations récurrentes
-- Ajoute recurrence_id pour regrouper les occurrences d'une série récurrente.
-- À exécuter sur les bases existantes (les nouvelles installations utilisent init-db.sql).

ALTER TABLE reservations
  ADD COLUMN recurrence_id CHAR(36) AFTER motif_annulation;

CREATE INDEX idx_recurrence ON reservations (recurrence_id);
