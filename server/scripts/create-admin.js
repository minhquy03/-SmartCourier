require("dotenv").config();
const bcrypt = require("bcryptjs");
const pool = require("../db/pool");

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters in .env.");
  const passwordHash = await bcrypt.hash(password, 12);
  await pool.query("INSERT INTO users(email,password_hash,role) VALUES($1,$2,'admin')", [email, passwordHash]);
  console.log(`Admin account created for ${email}. Password was hashed before storage.`);
}

createAdmin().catch((error) => { console.error("Admin creation failed:", error.message); process.exitCode = 1; }).finally(() => pool.end());
