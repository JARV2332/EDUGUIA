export const runtime = "nodejs";

import { requireDiplomaAdmin } from "@/lib/diplomas/require-diploma-admin";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireDiplomaAdmin(request);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  let body: { revocado?: boolean };
  try {
    body = (await request.json()) as { revocado?: boolean };
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  if (typeof body.revocado !== "boolean") {
    return Response.json({ error: "Envía revocado: true o false" }, { status: 400 });
  }

  const { data, error } = await auth.adminDb
    .from("diploma_certificados")
    .update({ revocado: body.revocado })
    .eq("id", id)
    .select("id, revocado")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ certificado: data });
}