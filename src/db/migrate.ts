import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pool from "../config/db";

const migrate = async () => {
  const dir = dirname(fileURLToPath(import.meta.url));
  const sql = readFileSync(join(dir, "schema.sql"), "utf8");

  try {
    await pool.query(sql);
    console.log("Database schema is up to date");
  } catch (err) {
    console.error("Migration failed:", (err as Error).message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

migrate();
