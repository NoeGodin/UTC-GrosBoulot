import pkg from 'pg';
const { Pool } = pkg;
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const adminPool = pool

let testPool = null;

export const createTestDatabase = async () => {
    const checkResult = await adminPool.query(`
      SELECT 1 FROM pg_database WHERE datname = 'test_db'
    `);

    if (checkResult.rows.length === 0) {
      await adminPool.query(`CREATE DATABASE test_db`);
    }

    testPool = new Pool({
      user: process.env.DBUSER || 'postgres',
      host: process.env.DBHOST || 'localhost',
      database: 'test_db',
      password: process.env.DBPASSWORD || '123',
      port: process.env.DBPORT || 5432
    });

    return true;
};

export const initTestDatabase = async () => {
    if (!testPool) {
      await createTestDatabase();
    }

    const createSQL = fs.readFileSync(path.join(__dirname, '..', 'db/scripts', 'create.sql'), 'utf8');
    console.log('create.sql content:', createSQL);
    await testPool.query(createSQL);
};

export const resetAndSeedTestDatabase = async () => {
    if (!testPool) {
      throw new Error('Test database not initialized');
    }

    const insertSQL = fs.readFileSync(path.join(__dirname, '..', 'db/scripts', 'insert.sql'), 'utf8');
    console.log('create.sql content:', insertSQL);
    await testPool.query(insertSQL);
};

export const closeTestPool = async () => {
    if (testPool) {
      await testPool.end();
      console.log('Test database connection closed');
    }
};

export { testPool };