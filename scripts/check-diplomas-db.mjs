import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (!m) continue;
  process.env[m[1]] = m[2].replace(/^"|"$/g, "");
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan variables en .env.local");
  process.exit(1);
}

const supabase = createClient(url, key);
const { error } = await supabase.from("diploma_plantillas").select("id").limit(1);
if (error) {
  console.log("PENDIENTE:", error.code, error.message);
  process.exit(2);
}
const { error: rpcErr } = await supabase.rpc("get_diploma_by_token", { p_token: "x".repeat(32) });
if (rpcErr) {
  console.log("RPC:", rpcErr.code, rpcErr.message);
  process.exit(3);
}
console.log("OK: diplomas listo en Supabase");