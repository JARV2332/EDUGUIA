export const runtime = "nodejs";

import { createClient } from "@supabase/supabase-js";
import { certificadoPublicUrl } from "@/lib/diplomas/urls";

export type PublicCertificado = {
  valido: boolean;
  revocado?: boolean;
  alumno_nombre?: string;
  curso_nombre?: string;
  fecha_emision?: string;
  plantilla_imagen_url?: string;
  imagen_generada_url?: string | null;
  pdf_generado_url?: string | null;
  url_validacion?: string;
};

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const clean = token?.trim();
  if (!clean || clean.length < 16) {
    return Response.json({ valido: false } satisfies PublicCertificado, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return Response.json({ valido: false }, { status: 503 });
  }

  const supabase = createClient(url, anonKey);
  const { data, error } = await supabase.rpc("get_diploma_by_token", { p_token: clean });

  if (error) {
    const needsMigration = error.code === "42883" || error.message.includes("get_diploma_by_token");
    return Response.json(
      { valido: false, error: needsMigration ? "Migración de diplomas pendiente en Supabase." : error.message },
      { status: needsMigration ? 503 : 500 }
    );
  }

  const row = Array.isArray(data) ? data[0] : null;
  if (!row) {
    return Response.json({ valido: false } satisfies PublicCertificado, { status: 404 });
  }

  if (row.revocado) {
    return Response.json({
      valido: false,
      revocado: true,
      alumno_nombre: row.alumno_nombre,
    } satisfies PublicCertificado);
  }

  return Response.json({
    valido: true,
    alumno_nombre: row.alumno_nombre,
    curso_nombre: row.curso_nombre,
    fecha_emision: row.fecha_emision,
    plantilla_imagen_url: row.plantilla_imagen_url,
    imagen_generada_url: row.imagen_generada_url ?? null,
    pdf_generado_url: row.pdf_generado_url ?? null,
    url_validacion: certificadoPublicUrl(clean),
  } satisfies PublicCertificado);
}