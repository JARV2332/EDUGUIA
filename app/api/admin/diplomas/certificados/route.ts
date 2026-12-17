export const runtime = "nodejs";

import { requireDiplomaAdmin } from "@/lib/diplomas/require-diploma-admin";
import { certificadoPublicUrl } from "@/lib/diplomas/urls";

export async function GET(request: Request) {
  try {
    const auth = await requireDiplomaAdmin(request);
    if ("error" in auth) return auth.error;

    const { searchParams } = new URL(request.url);
    const limitRaw = Number(searchParams.get("limit") ?? 50);
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 200) : 50;

    const { data, error } = await auth.adminDb
      .from("diploma_certificados")
      .select(
        "id, token, alumno_nombre, curso_nombre, fecha_emision, revocado, imagen_generada_url, pdf_generado_url, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      return Response.json({ error: error.message, needsMigration: error.code === "42P01" }, { status: 500 });
    }

    return Response.json({
      certificados: (data ?? []).map((c) => ({
        ...c,
        url_validacion: certificadoPublicUrl(c.token),
      })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al cargar certificados";
    return Response.json({ error: message }, { status: 500 });
  }
}