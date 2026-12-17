/**
 * Ejecuta un archivo .sql contra Postgres (Supabase).
 *
 * Requiere en .env.local:
 *   DATABASE_URL=postgresql://...
 *
 * Uso:
 *   node scripts/supabase-sql.mjs supabase/diplomas_apply.sql
 *   npm run supabase:sql -- supabase/diplomas_fix_function.sql
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { getDatabaseUrl, loadEnvLocal } from "./load-env-local.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
loadEnvLocal();

const fileArg = process.argv[2];
if (!fileArg) {
  console.error("Uso: node scripts/supabase-sql.mjs <archivo.sql>");
  process.exit(1);
}

const url = getDatabaseUrl();
if (!url) {
  console.error(
    "Falta DATABASE_URL en .env.local.\n" +
      "Supabase → Project Settings → Database → Connection string → URI (modo Session o Direct).\n" +
      "Pega la línea completa como DATABASE_URL=... (no la subas a Git)."
  );
  process.exit(1);
}

const sqlPath = resolve(root, fileArg);
const sql = readFileSync(sqlPath, "utf8");

const { Client } = await import("pg");
const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(sql);
  console.log("OK:", fileArg);
} catch (e) {
  console.error("Error SQL:", e.message);
  process.exit(2);
} finally {
  await client.end();
}