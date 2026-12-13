require("dotenv").config();
const fs = require("node:fs/promises");
const path = require("node:path");
const { createPublicTrackingToken } = require("../lib/public-tracking-token");
const pool = require("../db/pool");

async function migrate() {
  const client = await pool.connect();
  try {
    const files = (await fs.readdir(path.join(__dirname, "../db/migrations"))).filter((name) => name.endsWith(".sql")).sort();
    for (const filename of files) {
      let applied = false;
      try {
        const result = await client.query("SELECT 1 FROM schema_migrations WHERE filename=$1", [filename]);
        applied = result.rowCount > 0;
      } catch (error) { if (error.code !== "42P01") throw error; }
      if (applied) { console.log(`Already applied: ${filename}`); continue; }
      const sql = await fs.readFile(path.join(__dirname, "../db/migrations", filename), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations(filename) VALUES($1)", [filename]);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
      console.log(`Applied: ${filename}`);
    }

    const tokenColumn = await client.query("SELECT 1 FROM information_schema.columns WHERE table_schema=current_schema() AND table_name='parcels' AND column_name='public_tracking_token'");
    if (tokenColumn.rowCount) {
      await client.query("BEGIN");
      try {
        const missingTokens = await client.query("SELECT tracking_id FROM parcels WHERE public_tracking_token IS NULL FOR UPDATE");
        for (const parcel of missingTokens.rows) {
          await client.query("UPDATE parcels SET public_tracking_token=$2 WHERE tracking_id=$1 AND public_tracking_token IS NULL", [parcel.tracking_id, createPublicTrackingToken()]);
        }
        await client.query("COMMIT");
        if (missingTokens.rowCount) console.log(`Assigned public tracking links to ${missingTokens.rowCount} existing parcel(s).`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  } finally { client.release(); await pool.end(); }
}

migrate().catch((error) => { console.error("Migration failed:", error.message); process.exitCode = 1; });
