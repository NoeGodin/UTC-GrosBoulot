DROP SCHEMA IF EXISTS ai16ngar CASCADE;
CREATE SCHEMA ai16ngar;
SET SCHEMA 'ai16ngar';

CREATE TYPE application_state AS ENUM ('en attente', 'refusé', 'accepté');
CREATE TYPE offer_state AS ENUM ('non publiée', 'publiée', 'expirée');
CREATE TYPE position_status AS ENUM ('cadre', 'ETAM', 'ouvrier', 'stagiaire', 'alternant', 'apprenti', 'intérimaire', 'freelance', 'indépendant', 'auto-entrepreneur', 'portage salarial', 'volontaire', 'bénévole', 'service civique', 'autre');
CREATE TYPE organisation_type AS ENUM ('association', 'Eurl', 'Sarl','SASU');
CREATE TYPE user_status AS ENUM ('active', 'inactive');

CREATE TABLE IF NOT EXISTS organisations (
    siren INTEGER PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type organisation_type NOT NULL,
    headOffice TEXT NOT NULL,
    createdAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_organisations_siren ON organisations(siren);

CREATE TABLE IF NOT EXISTS job_sheets (
    id SERIAL PRIMARY KEY,
    organisationSiren INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    positionStatus position_status NOT NULL,
    manager VARCHAR(255) NOT NULL,
    jobType VARCHAR(100) NOT NULL,
    location VARCHAR(255) NOT NULL,
    workRhythm VARCHAR(100) NOT NULL,
    salaryRangeMin INTEGER NOT NULL,
    salaryRangeMax INTEGER NOT NULL,
    description TEXT NOT NULL,
    createdAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organisationSiren) REFERENCES organisations(siren) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS offers (
    id SERIAL PRIMARY KEY,
    jobSheetId INTEGER NOT NULL,
    state offer_state NOT NULL,
    validityDate DATE NOT NULL,
    indication VARCHAR(255) NOT NULL,
    numberOfRequestedPieces INTEGER NOT NULL,
    createdAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (jobSheetId) REFERENCES job_sheets(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS users (
    email VARCHAR(255) PRIMARY KEY,
    firstName VARCHAR(255) NOT NULL,
    lastName VARCHAR(255) NOT NULL,
    mobile VARCHAR(20) NOT NULL,
    password VARCHAR(255) NOT NULL,
    recruiterOrganisationSiren INTEGER,
    isAdmin BOOLEAN NOT NULL DEFAULT FALSE,
    status user_status NOT NULL,
    createdAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (recruiterOrganisationSiren) REFERENCES organisations(siren) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS candidacies (
    email VARCHAR(255) NOT NULL,
    offerId INTEGER NOT NULL,
    status application_state NOT NULL,
    createdAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (email) REFERENCES users(email) ON DELETE CASCADE,
    FOREIGN KEY (offerId) REFERENCES offers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS attachements (
    id SERIAL PRIMARY KEY,
    emailUser VARCHAR(255) NOT NULL,
    offerId INTEGER NOT NULL,
    path TEXT NOT NULL,
    name VARCHAR(100) NOT NULL,
    createdAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (emailUser) REFERENCES users(email) ON DELETE CASCADE,
    FOREIGN KEY (offerId) REFERENCES offers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS request_recruiter (
    email VARCHAR(255) NOT NULL,
    organisationSiren INTEGER NOT NULL,
    status application_state NOT NULL,
    createdAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (email) REFERENCES users(email) ON DELETE CASCADE,
    FOREIGN KEY (organisationSiren) REFERENCES organisations(siren) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS request_organisation (
    siren INTEGER PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(100) NOT NULL,
    headOffice TEXT NOT NULL,
    status application_state NOT NULL,
    requester VARCHAR(255) NOT NULL,
    createdAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (requester) REFERENCES users(email) ON DELETE CASCADE
);


