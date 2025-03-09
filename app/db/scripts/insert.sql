SET SCHEMA 'ai16ngar';
TRUNCATE TABLE offers CASCADE;
TRUNCATE TABLE job_sheets CASCADE;
TRUNCATE TABLE organisations CASCADE;

ALTER SEQUENCE job_sheets_id_seq RESTART WITH 1;
ALTER SEQUENCE offers_id_seq RESTART WITH 1;

INSERT INTO organisations (siren, name, type, head_office) VALUES
    (123456789, 'NoéCorp', 'Eurl', '689, rue Bernadette Sanchez'),
    (987654321, 'AaronCorp', 'Sarl', '5, rue Marie Langlois'),
    (456789123, 'TechSolutions', 'SAS', '42, avenue des Innovations, Paris'),
    (789123456, 'EcoVert', 'SA', '18, boulevard de l''Environnement, Lyon'),
    (321654987, 'ConsultGroup', 'EIRL', '77, rue de la Consultation, Nantes');

INSERT INTO job_sheets (organisation_siren, title, position_status, manager, job_type, location, work_rhythm, salary_range_min, salary_range_max, description)
VALUES
    (123456789, 'Développement application web', 'cadre', 'Michel Raymond', 'cybersécurité', 'Compiègne', '35 heures / semaine', 30000, 35000, 'Trouve les vulnérabilités'),
    (987654321, 'Manager du business', 'ETAM', 'Maxime Jougla', 'manager', 'Arcueil', '50 heures / semaine', 10000, 120000, 'Motive les équipes et gère tes vaches'),
    (123456789, 'Développement application mobile', 'cadre', 'Isabelle Nadeau', 'cybersécurité', 'Lyon', '40 heures / semaine', 35000, 40000, 'Développer une application mobile sécurisée'),
    (456789123, 'Analyste sécurité', 'cadre', 'Pierre Dupont', 'analyste', 'Paris', '35 heures / semaine', 45000, 55000, 'Analyser les risques de sécurité informatique'),
    (789123456, 'Technicien réseau', 'ETAM', 'Jean-Paul Guérin', 'maintenance', 'Marseille', '40 heures / semaine', 25000, 35000, 'Maintenance des infrastructures réseaux'),
    (321654987, 'Consultant en cybersécurité', 'cadre', 'Sophie Bertrand', 'consultant', 'Bordeaux', '35 heures / semaine', 55000, 65000, 'Accompagnement des entreprises sur la cybersécurité'),
    (123456789, 'Responsable sécurité informatique', 'cadre', 'Michel Raymond', 'sécurité informatique', 'Compiègne', '40 heures / semaine', 60000, 70000, 'Responsable des stratégies de sécurité informatique'),
    (987654321, 'Chef de projet IT', 'cadre', 'Maxime Jougla', 'management', 'Arcueil', '45 heures / semaine', 70000, 80000, 'Gestion de projets IT dans une entreprise de taille moyenne'),
    (456789123, 'Architecte systèmes et réseaux', 'cadre', 'Pierre Dupont', 'architecture', 'Paris', '40 heures / semaine', 50000, 60000, 'Conception des systèmes et des réseaux pour les clients'),
    (789123456, 'Technicien systèmes', 'ETAM', 'Jean-Paul Guérin', 'maintenance', 'Marseille', '40 heures / semaine', 27000, 35000, 'Installation et maintenance des systèmes informatiques');

INSERT INTO offers (job_sheet_id, state, validity_date, indication, number_of_requested_pieces) VALUES
    (1, 'publiée', '2025-12-31', 'CV, lettre de motivation, carte identité', 3),
    (2, 'expirée', '2026-12-31', 'CV', 1),
    (3, 'publiée', '2025-11-30', 'CV, lettre de motivation', 2),
    (4, 'en cours', '2025-10-15', 'CV, lettre de motivation', 5),
    (5, 'publiée', '2025-09-25', 'CV, lettre de motivation, références', 4),
    (6, 'expirée', '2026-01-15', 'CV', 2),
    (7, 'publiée', '2025-08-01', 'CV, lettre de motivation', 6),
    (8, 'en cours', '2025-11-10', 'CV, lettre de motivation, carte identité', 3);