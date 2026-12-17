/**
 * Aplica diplomas en Supabase (idempotente: supabase/diplomas_apply.sql).
 * Requiere DATABASE_URL en .env.local
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { getDatabaseUrl, loadEnvLocal } from "./load-env-local.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
loadEnvLocal();

const sqlPath = join(root, "supabase/diplomas_apply.sql");
const sql = readFileSync(sqlPath, "utf8");

const url = getDatabaseUrl();
if (!url) {
  console.log("Sin DATABASE_URL en .env.local. Pega este SQL en el dashboard:\n");
  console.log(sql);
  process.exit(0);
}

const { Client } = await import("pg");
const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(sql);
  console.log("Diplomas SQL aplicado correctamente.");
} catch (e) {
  console.error("Error:", e.message);
  process.exit(2);
} finally {
  await client.end();
}