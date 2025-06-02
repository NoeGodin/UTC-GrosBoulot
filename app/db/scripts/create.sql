CREATE TABLE IF NOT EXISTS organisations (
    siren INT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type ENUM('association', 'Eurl', 'Sarl', 'SASU') NOT NULL,
    headOffice TEXT NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS job_sheets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organisationSiren INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    positionStatus ENUM('cadre', 'ETAM', 'ouvrier', 'stagiaire', 'alternant', 'apprenti', 'intérimaire',
                        'freelance', 'indépendant', 'auto-entrepreneur', 'portage salarial', 'volontaire',
                        'bénévole', 'service civique', 'autre') NOT NULL,
    manager VARCHAR(255) NOT NULL,
    jobType VARCHAR(100) NOT NULL,
    location VARCHAR(255) NOT NULL,
    workRhythm VARCHAR(100) NOT NULL,
    salaryRangeMin INT NOT NULL,
    salaryRangeMax INT NOT NULL,
    description TEXT NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (organisationSiren) REFERENCES organisations(siren) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS offers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    jobSheetId INT NOT NULL,
    state ENUM('non publiée', 'publiée', 'expirée') NOT NULL,
    validityDate DATE NOT NULL,
    indication VARCHAR(255) NOT NULL,
    numberOfRequestedPieces INT NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (jobSheetId) REFERENCES job_sheets(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS users (
    email VARCHAR(255) PRIMARY KEY,
    firstName VARCHAR(255) NOT NULL,
    lastName VARCHAR(255) NOT NULL,
    mobile VARCHAR(20) NOT NULL,
    password VARCHAR(255) NOT NULL,
    recruiterOrganisationSiren INT,
    isAdmin BOOLEAN NOT NULL DEFAULT FALSE,
    status ENUM('active', 'inactive') NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (recruiterOrganisationSiren) REFERENCES organisations(siren) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS candidacies (
    email VARCHAR(255) NOT NULL,
    offerId INT NOT NULL,
    status ENUM('brouillon', 'en attente', 'refusé', 'accepté') NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (email) REFERENCES users(email) ON DELETE CASCADE,
    FOREIGN KEY (offerId) REFERENCES offers(id) ON DELETE CASCADE,
    PRIMARY KEY (email, offerId)
);

CREATE TABLE IF NOT EXISTS attachements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    emailUser VARCHAR(255) NOT NULL,
    offerId INT NOT NULL,
    path TEXT NOT NULL,
    name VARCHAR(100) NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (emailUser) REFERENCES users(email) ON DELETE CASCADE,
    FOREIGN KEY (offerId) REFERENCES offers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS request_recruiter (
    email VARCHAR(255) NOT NULL,
    organisationSiren INT NOT NULL,
    status ENUM('en attente', 'refusé', 'accepté') NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (email) REFERENCES users(email) ON DELETE CASCADE,
    FOREIGN KEY (organisationSiren) REFERENCES organisations(siren) ON DELETE CASCADE,
    PRIMARY KEY (email, organisationSiren)
);

CREATE TABLE IF NOT EXISTS request_organisation (
    siren INT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(100) NOT NULL,
    headOffice TEXT NOT NULL,
    status ENUM('en attente', 'refusé', 'accepté') NOT NULL,
    requester VARCHAR(255) NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (requester) REFERENCES users(email) ON DELETE CASCADE
);