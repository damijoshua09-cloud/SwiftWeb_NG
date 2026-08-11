/**
 * PostgreSQL connection pool.
 *
 * Uses a single DATABASE_URL connection string (the standard format that
 * every free-tier Postgres host — Render, Railway, Neon, Supabase — gives
 * you). SSL is enabled automatically in production because most hosted
 * Postgres providers require it.
 */

const { Pool } = require("pg");

if (!process.env.DATABASE_URL) {
  // Fail loudly and immediately rather than limping along without a DB.
  // eslint-disable-next-line no-console
  console.error(
    "FATAL: DATABASE_URL is not set. Copy .env.example to .env and fill it in."
  );
  process.exit(1);
}

const isProduction = process.env.NODE_ENV === "production";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isProduction ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
});

pool.on("error", (err) => {
  // eslint-disable-next-line no-console
  console.error("Unexpected PostgreSQL pool error:", err);
});

/**
 * Run a parameterized query. Always use $1, $2, ... placeholders —
 * never string-concatenate user input into SQL. This is what protects
 * every query in this project from SQL injection.
 */
async function query(text, params) {
  return pool.query(text, params);
}

module.exports = { pool, query };
