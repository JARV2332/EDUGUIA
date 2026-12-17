export const runtime = "nodejs";

import JSZip from "jszip";
import { requireDiplomaAdmin } from "@/lib/diplomas/require-diploma-admin";

async function fetchBuffer(url: string): Promise<Buffer | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const auth = await requireDiplomaAdmin(request);
  if ("error" in auth) return auth.error;

  let body: { ids?: string[] };
  try {
    body = (await request.json()) as { ids?: string[] };
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const ids = body.ids?.filter(Boolean) ?? [];
  if (ids.length === 0) {
    return Response.json({ error: "Selecciona certificados para descargar." }, { status: 400 });
  }
  if (ids.length > 100) {
    return Response.json({ error: "Máximo 100 archivos por ZIP." }, { status: 400 });
  }

  const { data, error } = await auth.adminDb
    .from("diploma_certificados")
    .select("id, alumno_nombre, imagen_generada_url, pdf_generado_url")
    .in("id", ids);

  if (error) return Response.json({ error: error.message }, { status: 500 });

  const zip = new JSZip();
  let added = 0;

  for (const row of data ?? []) {
    const safeName = row.alumno_nombre.replace(/[^\w\s.-áéíóúñÁÉÍÓÚÑ]/g, "").trim() || row.id;
    if (row.imagen_generada_url) {
      const png = await fetchBuffer(row.imagen_generada_url);
      if (png) {
        zip.file(`${safeName}.png`, png);
        added += 1;
      }
    }
    if (row.pdf_generado_url) {
      const pdf = await fetchBuffer(row.pdf_generado_url);
      if (pdf) {
        zip.file(`${safeName}.pdf`, pdf);
        added += 1;
      }
    }
  }

  if (added === 0) {
    return Response.json({ error: "No hay archivos generados para esos certificados." }, { status: 404 });
  }

  const buffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  return new Response(buffer, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="diplomas-edukids.zip"`,
    },
  });
}