import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';

dotenv.config();

//TODO : create and populate database if it doesnt exist (like the process in testdb.js)
export const pool = new Pool({
    user: process.env.DBUSER || 'postgres',
    host: process.env.DBHOST || 'localhost',
    database: process.env.NODE_ENV === 'test' ? 'test_db' : (process.env.DBNAME || 'postgres'),
    password: process.env.DBPASSWORD || '123',
    port: process.env.DBPORT || 5432,
    options: '-c search_path=ai16ngar'
});

export const PostgreSQL = (req, res, next) => {
    req.pool = pool;
    next();
};
