import { expect } from "expect";
import { pool } from "./db.js";

describe("Database Connection Tests", () => {
  let client;

  after(async () => {
    if (client) {
      client.release();
    }
    await pool.end();
  });

  it("should connect to the database successfully", async function () {
    this.timeout(5000);
    client = await pool.connect();
    expect(client).toBeTruthy();
  });

  it("should be able to execute a simple query", async function () {
    this.timeout(3000);
    const result = await client.query("SELECT NOW() as current_time");
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toHaveProperty("current_time");
  });

  it("should verify PostgreSQL connection parameters", async function () {
    const result = await client.query(
      "SELECT current_database() as db, current_user as user",
    );
    expect(result.rows).toHaveLength(1);

    const { db, user } = result.rows[0];
    const expectedDb =
      process.env.NODE_ENV === "test"
        ? "test_db"
        : process.env.DBNAME || "postgres";
    const expectedUser = process.env.DBUSER || "postgres";

    expect(db).toBe(expectedDb);
    expect(user).toBe(expectedUser);
  });

  it("should be able to check table existence", async function () {
    const result = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public'
      ) as has_tables
    `);
  });
});
