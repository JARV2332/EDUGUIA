export const runtime = "nodejs";

import { requireDiplomaAdmin } from "@/lib/diplomas/require-diploma-admin";

export async function GET(request: Request) {
  try {
    const auth = await requireDiplomaAdmin(request);
    if ("error" in auth) return auth.error;

    const { data, error } = await auth.adminDb
      .from("diploma_plantillas")
      .select("id, nombre, imagen_url, activa, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      return Response.json({ error: error.message, needsMigration: error.code === "42P01" }, { status: 500 });
    }
    return Response.json({ plantillas: data ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al cargar plantillas";
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireDiplomaAdmin(request);
    if ("error" in auth) return auth.error;

    const form = await request.formData();
    const file = form.get("file");
    const nombre = String(form.get("nombre") ?? "Plantilla diploma").trim() || "Plantilla diploma";

    if (!(file instanceof File)) {
      return Response.json({ error: "Selecciona la imagen del diploma." }, { status: 400 });
    }

    const { uploadDiplomaPlantilla } = await import("@/lib/diplomas/upload-plantilla");
    const uploaded = await uploadDiplomaPlantilla(file);
    const { data, error } = await auth.adminDb
      .from("diploma_plantillas")
      .insert({ nombre, imagen_url: uploaded.url, activa: true })
      .select("id, nombre, imagen_url, activa, created_at")
      .single();

    if (error) {
      return Response.json({ error: error.message, needsMigration: error.code === "42P01" }, { status: 500 });
    }
    return Response.json({ plantilla: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al subir plantilla";
    console.error("[diplomas/plantillas POST]", err);
    const status = message.includes("SERVICE_ROLE") || message.includes("Supabase") ? 500 : 400;
    return Response.json({ error: message }, { status });
  }
}