export const runtime = "nodejs";

import { requireLmsAdmin } from "@/lib/auth/require-lms-admin";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireLmsAdmin(request);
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

  const { data, error } = await auth.supabase
    .from("diploma_certificados")
    .update({ revocado: body.revocado })
    .eq("id", id)
    .select("id, revocado")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ certificado: data });
}