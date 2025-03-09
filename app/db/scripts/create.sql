DROP SCHEMA IF EXISTS ai16ngar CASCADE;
CREATE SCHEMA ai16ngar;
SET SCHEMA 'ai16ngar';

CREATE TABLE IF NOT EXISTS organisations (
    siren INTEGER PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(100) NOT NULL,
    head_office TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_organisations_siren ON organisations(siren);

CREATE TABLE IF NOT EXISTS job_sheets (
    id SERIAL PRIMARY KEY,
    organisation_siren INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    position_status VARCHAR(100) NOT NULL,
    manager VARCHAR(255) NOT NULL,
    job_type VARCHAR(100) NOT NULL,
    location VARCHAR(255) NOT NULL,
    work_rhythm VARCHAR(100) NOT NULL,
    salary_range_min INTEGER NOT NULL,
    salary_range_max INTEGER NOT NULL,
    description TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organisation_siren) REFERENCES organisations(siren) ON DELETE CASCADE
);
-- TODO : need to add offers object to job_sheets

CREATE TABLE IF NOT EXISTS offers (
    id SERIAL PRIMARY KEY,
    job_sheet_id INTEGER NOT NULL,
    state VARCHAR(100) NOT NULL,
    validity_date DATE NOT NULL,
    indication VARCHAR(255) NOT NULL,
    number_of_requested_pieces INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (job_sheet_id) REFERENCES job_sheets(id) ON DELETE CASCADE
);
