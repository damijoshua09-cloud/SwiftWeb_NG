/**
 * One-time script to create (or reset the password of) the admin account
 * used to log in to the dashboard.
 *
 * Usage:
 *   node db/seedAdmin.js admin@swiftwebng.com "a-strong-password"
 *
 * Run this once after the database schema has been created (see README.md).
 */

require("dotenv").config();
const bcrypt = require("bcrypt");
const { pool, query } = require("../config/db");

async function main() {
  const [, , email, password] = process.argv;

  if (!email || !password) {
    console.error('Usage: node db/seedAdmin.js "you@email.com" "your-password"');
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("Password must be at least 8 characters.");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const existing = await query("SELECT id FROM admin_users WHERE email = $1", [email.toLowerCase()]);

  if (existing.rows.length > 0) {
    await query("UPDATE admin_users SET password_hash = $1 WHERE email = $2", [
      passwordHash,
      email.toLowerCase(),
    ]);
    console.log(`Updated password for existing admin: ${email}`);
  } else {
    await query("INSERT INTO admin_users (email, password_hash) VALUES ($1, $2)", [
      email.toLowerCase(),
      passwordHash,
    ]);
    console.log(`Created new admin account: ${email}`);
  }

  await pool.end();
}

main().catch((err) => {
  console.error("Failed to seed admin:", err);
  process.exit(1);
});
