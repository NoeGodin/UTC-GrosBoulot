SET SCHEMA 'ai16ngar';
TRUNCATE TABLE offers CASCADE;
TRUNCATE TABLE job_sheets CASCADE;
TRUNCATE TABLE organisations CASCADE;

ALTER SEQUENCE job_sheets_id_seq RESTART WITH 1;
ALTER SEQUENCE offers_id_seq RESTART WITH 1;

INSERT INTO organisations (siren, name, type, headOffice) VALUES
    (123456789, 'NoéCorp', 'Eurl', '689, rue Bernadette Sanchez'),
    (987654321, 'AaronCorp', 'Sarl', '5, rue Marie Langlois'),
    (456789123, 'TechSolutions', 'SASU', '42, avenue des Innovations, Paris'),
    (789123456, 'EcoVert', 'SASU', '18, boulevard de l''Environnement, Lyon'),
    (321654987, 'ConsultGroup', 'association', '77, rue de la Consultation, Nantes');

INSERT INTO job_sheets (organisationSiren, title, positionStatus, manager, jobType, location, workRhythm, salaryRangeMin, salaryRangeMax, description)
VALUES
    (321654987, 'Développement application web', 'cadre', 'Michel Raymond', 'cybersécurité', 'Compiègne', '35 heures / semaine', 30000, 35000, 'Trouve les vulnérabilités'),
    (987654321, 'Manager du business', 'ETAM', 'Maxime Jougla', 'manager', 'Arcueil', '50 heures / semaine', 10000, 120000, 'Motive les équipes et gère tes vaches'),
    (321654987, 'Développement application mobile', 'cadre', 'Isabelle Nadeau', 'cybersécurité', 'Lyon', '40 heures / semaine', 35000, 40000, 'Développer une application mobile sécurisée'),
    (456789123, 'Analyste sécurité', 'cadre', 'Pierre Dupont', 'analyste', 'Paris', '35 heures / semaine', 45000, 55000, 'Analyser les risques de sécurité informatique'),
    (789123456, 'Technicien réseau', 'ETAM', 'Jean-Paul Guérin', 'maintenance', 'Marseille', '40 heures / semaine', 25000, 35000, 'Maintenance des infrastructures réseaux'),
    (321654987, 'Consultant en cybersécurité', 'cadre', 'Sophie Bertrand', 'consultant', 'Bordeaux', '35 heures / semaine', 55000, 65000, 'Accompagnement des entreprises sur la cybersécurité'),
    (321654987, 'Responsable sécurité informatique', 'cadre', 'Michel Raymond', 'sécurité informatique', 'Compiègne', '40 heures / semaine', 60000, 70000, 'Responsable des stratégies de sécurité informatique'),
    (987654321, 'Chef de projet IT', 'cadre', 'Maxime Jougla', 'management', 'Arcueil', '45 heures / semaine', 70000, 80000, 'Gestion de projets IT dans une entreprise de taille moyenne'),
    (456789123, 'Architecte systèmes et réseaux', 'cadre', 'Pierre Dupont', 'architecture', 'Paris', '40 heures / semaine', 50000, 60000, 'Conception des systèmes et des réseaux pour les clients'),
    (789123456, 'Technicien systèmes', 'ETAM', 'Jean-Paul Guérin', 'maintenance', 'Marseille', '40 heures / semaine', 27000, 35000, 'Installation et maintenance des systèmes informatiques');

INSERT INTO offers (jobSheetId, state, validityDate, indication, numberOfRequestedPieces) VALUES
    (1, 'publiée', '2025-12-31', 'CV, lettre de motivation, carte identité', 3),
    (2, 'expirée', '2026-12-31', 'CV', 1),
    (3, 'publiée', '2025-11-30', 'CV, lettre de motivation', 2),
    (4, 'non publiée', '2025-10-15', 'CV, lettre de motivation', 2),
    (5, 'publiée', '2025-09-25', 'CV, lettre de motivation, références', 3),
    (6, 'expirée', '2026-01-15', 'CV', 1),
    (7, 'publiée', '2025-08-01', 'CV, lettre de motivation', 2),
    (8, 'publiée', '2025-11-10', 'CV, lettre de motivation, carte identité', 3);

INSERT INTO users (email, firstName, lastName, mobile, password, recruiterOrganisationSiren, isAdmin, status)
VALUES
    ('test@test.com', 'Test', 'Test', '0612345678', 'test', NULL, FALSE,'active'),
     ('admin@admin.com', 'Admin', 'Admin', '0612345678', 'admin', NULL, TRUE, 'active'),
    ('alice.dupont@example.com', 'Alice', 'Dupont', '0612345678', 'hashed_password1', NULL, FALSE, 'active'),
    ('bob.martin@example.com', 'Bob', 'Martin', '0623456789', 'hashed_password2', 123456789, TRUE, 'active'),
    ('charlie.durand@example.com', 'Charlie', 'Durand', '0634567890', 'hashed_password3', 987654321, FALSE, 'active'),
    ('diane.leclerc@example.com', 'Diane', 'Leclerc', '0645678901', 'hashed_password4', NULL, FALSE, 'active'),
    ('eric.bernard@example.com', 'Eric', 'Bernard', '0656789012', 'hashed_password5', 321654987, TRUE, 'active'),
    ('fiona.robert@example.com', 'Fiona', 'Robert', '0667890123', 'hashed_password6', NULL, FALSE, 'active'),
    ('george.moreau@example.com', 'George', 'Moreau', '0678901234', 'hashed_password7', 456789123, FALSE, 'active'),
    ('hannah.fabre@example.com', 'Hannah', 'Fabre', '0689012345', 'hashed_password8', NULL, FALSE, 'inactive'),
    ('ian.renard@example.com', 'Ian', 'Renard', '0690123456', 'hashed_password9', 789123456, FALSE, 'active'),
    ('julie.pierre@example.com', 'Julie', 'Pierre', '0601234567', 'hashed_password10', NULL, FALSE, 'active');

INSERT INTO candidacies (email, offerId, status)
VALUES
    ('alice.dupont@example.com', 1, 'en attente'),
    ('bob.martin@example.com', 2, 'refusé'),
    ('charlie.durand@example.com', 3, 'accepté'),
    ('diane.leclerc@example.com', 4, 'en attente'),
    ('eric.bernard@example.com', 5, 'en attente'),
    ('fiona.robert@example.com', 6, 'refusé'),
    ('george.moreau@example.com', 7, 'accepté'),
    ('hannah.fabre@example.com', 8, 'en attente'),
    ('ian.renard@example.com', 1, 'en attente'),
    ('julie.pierre@example.com', 2, 'refusé'),
    ('alice.dupont@example.com', 3, 'accepté'),
    ('bob.martin@example.com', 4, 'en attente'),
    ('charlie.durand@example.com', 5, 'accepté'),
    ('diane.leclerc@example.com', 6, 'refusé'),
    ('eric.bernard@example.com', 7, 'en attente'),
    ('fiona.robert@example.com', 8, 'accepté'),
    ('george.moreau@example.com', 1, 'refusé'),
    ('hannah.fabre@example.com', 2, 'en attente'),
    ('ian.renard@example.com', 3, 'accepté'),
    ('julie.pierre@example.com', 4, 'refusé'),
    ('alice.dupont@example.com', 5, 'en attente'),
    ('bob.martin@example.com', 6, 'refusé'),
    ('charlie.durand@example.com', 7, 'accepté'),
    ('diane.leclerc@example.com', 8, 'en attente'),
    ('eric.bernard@example.com', 1, 'refusé');

INSERT INTO request_recruiter (email, organisationSiren, status)
VALUES
    ('alice.dupont@example.com', 123456789, 'en attente'),
    ('charlie.durand@example.com', 987654321, 'accepté'),
    ('diane.leclerc@example.com', 456789123, 'refusé'),
    ('hannah.fabre@example.com', 321654987, 'accepté'),
    ('ian.renard@example.com', 789123456, 'refusé'),
    ('julie.pierre@example.com', 123456789, 'en attente'),
    ('fiona.robert@example.com', 987654321, 'accepté');

INSERT INTO request_organisation (siren, name, type, headOffice, status, requester)
VALUES
    (111111111, 'NewTech', 'Sarl', '15, rue des Startups, Paris', 'en attente', 'diane.leclerc@example.com'),
    (987654321, 'AaronCorp', 'Sarl', '5, rue Marie Langlois', 'accepté', 'charlie.durand@example.com'),
    (222222222, 'GreenWorld', 'SASU', '12, rue Verte, Bordeaux', 'refusé', 'ian.renard@example.com'),
    (333333333, 'EduFuture', 'association', '8, boulevard de l''Éducation, Marseille', 'en attente','eric.bernard@example.com');

INSERT INTO attachements (emailUser, offerId, path, name)
VALUES
    ('alice.dupont@example.com', 1, '/uploads/alice_cv.pdf', 'CV'),
    ('bob.martin@example.com', 2, '/uploads/bob_motivation.pdf', 'Lettre de motivation'),
    ('charlie.durand@example.com', 3, '/uploads/charlie_cv.pdf', 'CV'),
    ('diane.leclerc@example.com', 4, '/uploads/diane_id.pdf', 'Carte identité'),
    ('eric.bernard@example.com', 5, '/uploads/eric_cv.pdf', 'CV'),
    ('fiona.robert@example.com', 6, '/uploads/fiona_reference.pdf', 'Références'),
    ('george.moreau@example.com', 7, '/uploads/george_cv.pdf', 'CV'),
    ('hannah.fabre@example.com', 8, '/uploads/hannah_motivation.pdf', 'Lettre de motivation'),
    ('ian.renard@example.com', 1, '/uploads/ian_id.pdf', 'Carte identité'),
    ('julie.pierre@example.com', 2, '/uploads/julie_cv.pdf', 'CV');
