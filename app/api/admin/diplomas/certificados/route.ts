export const runtime = "nodejs";

import { requireLmsAdmin } from "@/lib/auth/require-lms-admin";
import { certificadoPublicUrl } from "@/lib/diplomas/urls";

export async function GET(request: Request) {
  const auth = await requireLmsAdmin(request);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const limit = Math.min(Number(searchParams.get("limit") ?? 50), 200);

  const { data, error } = await auth.supabase
    .from("diploma_certificados")
    .select("id, token, alumno_nombre, curso_nombre, fecha_emision, revocado, imagen_generada_url, pdf_generado_url, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) return Response.json({ error: error.message, needsMigration: error.code === "42P01" }, { status: 500 });

  return Response.json({
    certificados: (data ?? []).map((c) => ({
      ...c,
      url_validacion: certificadoPublicUrl(c.token),
    })),
  });
}