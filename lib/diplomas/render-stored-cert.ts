import type { SupabaseClient } from "@supabase/supabase-js";
import type { DiplomaLayoutOverrides } from "@/lib/diplomas/auto-layout";
import { uploadDiplomaAsset } from "@/lib/diplomas/storage";

type CertRow = {
  id: string;
  token: string;
  alumno_nombre: string;
  curso_nombre: string;
  fecha_emision: string;
};

export async function renderAndStoreCertificadoFiles(
  adminDb: SupabaseClient,
  plantillaUrl: string,
  cert: CertRow,
  layoutOverrides?: DiplomaLayoutOverrides | null
): Promise<{ imagen_generada_url: string; pdf_generado_url: string }> {
  const { renderDiplomaPdf, renderDiplomaPng } = await import("@/lib/diplomas/render-diploma");

  const pngBuffer = await renderDiplomaPng({
    plantillaUrl,
    token: cert.token,
    alumnoNombre: cert.alumno_nombre,
    cursoNombre: cert.curso_nombre,
    fechaEmision: cert.fecha_emision,
    layoutOverrides,
  });
  const pdfBuffer = await renderDiplomaPdf(pngBuffer, cert.alumno_nombre);
  const imagen_generada_url = await uploadDiplomaAsset(cert.id, "png", pngBuffer);
  const pdf_generado_url = await uploadDiplomaAsset(cert.id, "pdf", pdfBuffer);

  const { error } = await adminDb
    .from("diploma_certificados")
    .update({ imagen_generada_url, pdf_generado_url })
    .eq("id", cert.id);

  if (error) throw new Error(error.message);

  return { imagen_generada_url, pdf_generado_url };
}