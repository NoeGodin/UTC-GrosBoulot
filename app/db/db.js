import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

export const pool = mysql.createPool({
  user: process.env.DBUSER || "username",
  host: process.env.DBHOST || "tuxa.sme.utc.fr",
  database: process.env.DBNAME || "ai16p010",
  password: process.env.DBPASSWORD || "password",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});
