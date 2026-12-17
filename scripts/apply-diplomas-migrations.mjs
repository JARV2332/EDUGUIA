/**
 * Aplica migraciones 020–022 de diplomas en Supabase.
 * Uso: DATABASE_URL="postgresql://..." node scripts/apply-diplomas-migrations.mjs
 * También puedes copiar el SQL concatenado en el SQL Editor del dashboard.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = [
  "supabase/migrations/020_diplomas.sql",
  "supabase/migrations/021_diplomas_archivos.sql",
  "supabase/migrations/022_diplomas_public_files.sql",
];

const sql = files.map((f) => readFileSync(join(root, f), "utf8")).join("\n\n");

const url = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
if (!url) {
  console.log("Sin DATABASE_URL. Ejecuta este SQL en Supabase → SQL Editor:\n");
  console.log(sql);
  process.exit(0);
}

const { Client } = await import("pg");
const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(sql);
  console.log("Migraciones 020–022 aplicadas correctamente.");
} finally {
  await client.end();
}