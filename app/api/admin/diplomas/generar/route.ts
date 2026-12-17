export const runtime = "nodejs";
export const maxDuration = 300;

import { requireDiplomaAdmin } from "@/lib/diplomas/require-diploma-admin";
import { parseListaAlumnos } from "@/lib/diplomas/parse-alumnos";
import type { DiplomaLayoutOverrides } from "@/lib/diplomas/auto-layout";
import { renderAndStoreCertificadoFiles } from "@/lib/diplomas/render-stored-cert";
import { certificadoPublicUrl, newCertificadoToken } from "@/lib/diplomas/urls";

type AlumnoInput = { alumno_nombre: string; curso_nombre: string };

type GenerarBody = {
  plantilla_id?: string;
  curso_por_defecto?: string;
  lista_alumnos?: string;
  alumnos?: AlumnoInput[];
  fecha_emision?: string;
  layout?: DiplomaLayoutOverrides;
};

export async function POST(request: Request) {
  try {
    const auth = await requireDiplomaAdmin(request);
    if ("error" in auth) return auth.error;

    let body: GenerarBody;
    try {
      body = (await request.json()) as GenerarBody;
    } catch {
      return Response.json({ error: "Datos inválidos" }, { status: 400 });
    }

    const plantillaId = body.plantilla_id?.trim();
    const cursoDefault = body.curso_por_defecto?.trim() ?? "";
    const lista = body.lista_alumnos ?? "";

    if (!plantillaId) return Response.json({ error: "Elige una plantilla de diploma." }, { status: 400 });
    if (!cursoDefault) return Response.json({ error: "Indica el nombre del curso." }, { status: 400 });

    let alumnos: AlumnoInput[] = Array.isArray(body.alumnos) ? body.alumnos : [];
    if (alumnos.length === 0) {
      alumnos = parseListaAlumnos(lista, cursoDefault);
    }

    if (alumnos.length === 0) {
      return Response.json({ error: "Agrega al menos un alumno." }, { status: 400 });
    }
    if (alumnos.length > 200) {
      return Response.json({ error: "Máximo 200 diplomas por lote." }, { status: 400 });
    }

    const fecha =
      body.fecha_emision && /^\d{4}-\d{2}-\d{2}$/.test(body.fecha_emision)
        ? body.fecha_emision
        : new Date().toISOString().slice(0, 10);

    const { data: plantilla, error: plantillaError } = await auth.adminDb
      .from("diploma_plantillas")
      .select("id, imagen_url")
      .eq("id", plantillaId)
      .maybeSingle();

    if (plantillaError) {
      return Response.json(
        { error: plantillaError.message, needsMigration: plantillaError.code === "42P01" },
        { status: 500 }
      );
    }
    if (!plantilla?.imagen_url) {
      return Response.json({ error: "Plantilla no encontrada." }, { status: 404 });
    }

    const rows = alumnos.map((a) => ({
      token: newCertificadoToken(),
      plantilla_id: plantillaId,
      alumno_nombre: a.alumno_nombre.trim(),
      curso_nombre: (a.curso_nombre || cursoDefault).trim(),
      fecha_emision: fecha,
    }));

    const { data: inserted, error } = await auth.adminDb
      .from("diploma_certificados")
      .insert(rows)
      .select("id, token, alumno_nombre, curso_nombre, fecha_emision");

    if (error) {
      return Response.json({ error: error.message, needsMigration: error.code === "42P01" }, { status: 500 });
    }

    const layoutOverrides = body.layout ?? null;

    const certificados = [];
    const errores: string[] = [];

    for (const cert of inserted ?? []) {
      try {
        const files = await renderAndStoreCertificadoFiles(
          auth.adminDb,
          plantilla.imagen_url,
          cert,
          layoutOverrides
        );
        certificados.push({
          ...cert,
          ...files,
          url_validacion: certificadoPublicUrl(cert.token),
        });
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Error al generar archivo";
        errores.push(`${cert.alumno_nombre}: ${msg}`);
        certificados.push({
          ...cert,
          url_validacion: certificadoPublicUrl(cert.token),
        });
      }
    }

    return Response.json({
      count: certificados.length,
      certificados,
      errores: errores.length ? errores : undefined,
    });
  } catch (err) {
    console.error("[diplomas/generar POST]", err);
    const message = err instanceof Error ? err.message : "Error al generar diplomas";
    return Response.json({ error: message }, { status: 500 });
  }
}