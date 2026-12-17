export const runtime = "nodejs";
export const maxDuration = 60;

import { requireDiplomaAdmin } from "@/lib/diplomas/require-diploma-admin";
import type { DiplomaLayoutOverrides } from "@/lib/diplomas/auto-layout";

type Body = {
  plantilla_id?: string;
  alumno_nombre?: string;
  layout?: DiplomaLayoutOverrides;
};

export async function POST(request: Request) {
  try {
    const auth = await requireDiplomaAdmin(request);
    if ("error" in auth) return auth.error;

    let body: Body;
    try {
      body = (await request.json()) as Body;
    } catch {
      return Response.json({ error: "JSON inválido" }, { status: 400 });
    }

    const plantillaId = body.plantilla_id?.trim();
    const nombre = body.alumno_nombre?.trim() || "Nombre de alumno";
    if (!plantillaId) {
      return Response.json({ error: "Elige una plantilla." }, { status: 400 });
    }

    const { data: plantilla, error } = await auth.adminDb
      .from("diploma_plantillas")
      .select("imagen_url")
      .eq("id", plantillaId)
      .maybeSingle();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    if (!plantilla?.imagen_url) return Response.json({ error: "Plantilla no encontrada." }, { status: 404 });

    const { renderDiplomaPng } = await import("@/lib/diplomas/render-diploma");
    const png = await renderDiplomaPng({
      plantillaUrl: plantilla.imagen_url,
      token: "00000000000000000000000000000001",
      alumnoNombre: nombre,
      cursoNombre: "Curso ejemplo",
      fechaEmision: new Date().toISOString().slice(0, 10),
      layoutOverrides: body.layout,
    });

    return new Response(new Uint8Array(png), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error en vista previa";
    return Response.json({ error: message }, { status: 500 });
  }
}