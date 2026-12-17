export const runtime = "nodejs";
export const maxDuration = 300;

import { requireDiplomaAdmin } from "@/lib/diplomas/require-diploma-admin";
import type { DiplomaLayoutOverrides } from "@/lib/diplomas/auto-layout";
import { renderAndStoreCertificadoFiles } from "@/lib/diplomas/render-stored-cert";
import { certificadoPublicUrl } from "@/lib/diplomas/urls";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireDiplomaAdmin(request);
    if ("error" in auth) return auth.error;

    const { id } = await context.params;
    let layout: DiplomaLayoutOverrides | undefined;
    try {
      const body = (await request.json()) as { layout?: DiplomaLayoutOverrides };
      layout = body.layout;
    } catch {
      layout = undefined;
    }

    const { data: cert, error: certErr } = await auth.adminDb
      .from("diploma_certificados")
      .select("id, token, alumno_nombre, curso_nombre, fecha_emision, plantilla_id")
      .eq("id", id)
      .maybeSingle();

    if (certErr) return Response.json({ error: certErr.message }, { status: 500 });
    if (!cert) return Response.json({ error: "Certificado no encontrado." }, { status: 404 });

    const { data: plantilla, error: pErr } = await auth.adminDb
      .from("diploma_plantillas")
      .select("imagen_url")
      .eq("id", cert.plantilla_id)
      .maybeSingle();

    if (pErr || !plantilla?.imagen_url) {
      return Response.json({ error: "Plantilla no encontrada." }, { status: 404 });
    }

    const files = await renderAndStoreCertificadoFiles(auth.adminDb, plantilla.imagen_url, cert, layout);

    return Response.json({
      certificado: {
        ...cert,
        ...files,
        url_validacion: certificadoPublicUrl(cert.token),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al regenerar";
    return Response.json({ error: message }, { status: 500 });
  }
}