import { createClient } from "@/lib/supabase/route-handler";
import { getLmsUserRole } from "@/lib/auth/get-lms-user-role";

type AdminResult =
  | { supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>; user: { id: string } }
  | { error: Response };

export async function requireLmsAdmin(_request: Request): Promise<AdminResult> {
  try {
    const supabase = await createClient();
    if (!supabase) {
      return { error: Response.json({ error: "Supabase no configurado" }, { status: 500 }) };
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) {
      return { error: Response.json({ error: userError.message }, { status: 401 }) };
    }

    if (!user) {
      return { error: Response.json({ error: "No autorizado. Entra en /campus/login?role=admin" }, { status: 401 }) };
    }

    const role = await getLmsUserRole(supabase, user.id);
    if (role !== "admin") {
      return { error: Response.json({ error: "Solo administradores del campus" }, { status: 403 }) };
    }

    return { supabase, user: { id: user.id } };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error de autenticación";
    return { error: Response.json({ error: message }, { status: 500 }) };
  }
}
