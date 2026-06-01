-- scripts/seed-data.sql
-- Données de test supplémentaires pour SIGES-MINPOSTEL

USE siges_minpostel;

-- Ajouter des utilisateurs de test (mot de passe : Test1234 pour tous)
-- Hash bcrypt réel de "Test1234"
INSERT INTO utilisateurs (nom, prenom, email, telephone, mot_de_passe, role, confirme) VALUES
('Mbarga', 'Jean', 'jean.mbarga@minpostel.cm', '+237670000001', '$2a$12$dn9j4FsM2K8mZ.YpZ0pK8eK/CL5Ipb5fXxV94L5Nf3Hh5g3pBNgFy', 'user', TRUE),
('Nkomo', 'Marie', 'marie.nkomo@minpostel.cm', '+237670000002', '$2a$12$dn9j4FsM2K8mZ.YpZ0pK8eK/CL5Ipb5fXxV94L5Nf3Hh5g3pBNgFy', 'user', TRUE)
ON DUPLICATE KEY UPDATE email = VALUES(email);

-- Afficher un résumé
SELECT 'Donnees de test ajoutees !' as Message;
SELECT COUNT(*) as 'Nombre utilisateurs' FROM utilisateurs;
SELECT COUNT(*) as 'Nombre salles' FROM salles;
