SET SCHEMA 'ai16ngar';

TRUNCATE TABLE organisations;
INSERT INTO organisations (siren, name, type, head_office)
VALUES
    (123456789, 'NoéCorp', 'Eurl', '689, rue Bernadette Sanchez'),
    (987654321, 'AaronCorp', 'Sarl', '5, rue Marie Langlois'),
    (456789123, 'TechSolutions', 'SAS', '42, avenue des Innovations, Paris'),
    (789123456, 'EcoVert', 'SA', '18, boulevard de l''Environnement, Lyon'),
    (321654987, 'ConsultGroup', 'EIRL', '77, rue de la Consultation, Nantes');
