require("dotenv").config();
const bcrypt = require("bcryptjs");
const pool = require("../db/pool");

async function createAdmin() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(73370101)");

    const existingAdmin = await client.query("SELECT 1 FROM users WHERE role='admin' LIMIT 1");
    if (existingAdmin.rowCount > 0) {
      await client.query("COMMIT");
      console.log("An Admin account already exists; initial Admin setup was skipped.");
      return;
    }

    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password || password.length < 12) {
      throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters.");
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await client.query("INSERT INTO users(email,password_hash,role) VALUES($1,$2,'admin')", [email, passwordHash]);
    await client.query("COMMIT");
    console.log(`Admin account created for ${email}. Password was hashed before storage.`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

createAdmin().catch((error) => { console.error("Admin creation failed:", error.message); process.exitCode = 1; }).finally(() => pool.end());
