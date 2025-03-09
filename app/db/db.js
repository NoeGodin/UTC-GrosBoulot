import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';

dotenv.config();

console.log(process.env.DBDATABASE)
export const pool = new Pool({
    user: process.env.DBUSER || 'postgres',
    host: process.env.DBHOST || 'localhost',
    database: process.env.DBDATABASE || 'postgres',
    password: process.env.DBPASSWORD || '123',
    port: process.env.DBPORT || 5432,
    options: '-c search_path=ai16ngar'
});

export const PostgreSQL = (req, res, next) => {
    req.pool = pool;
    next();
};
