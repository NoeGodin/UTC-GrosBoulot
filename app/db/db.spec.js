import { expect } from "expect";
import { pool } from "./db.js";

describe("Database Connection Tests", () => {
  it("should connect to the database successfully", async function () {
    this.timeout(5000);

    const conn = await pool.getConnection();

    expect(conn).toBeTruthy();
  });

  it("should be able to execute a simple query", async function () {
    this.timeout(3000);

    const [rows] = await pool.query("SELECT NOW() AS `current_time`");

    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveProperty("current_time");
  });
});
