import type { SupabaseClient } from "@supabase/supabase-js";
import { requireLmsAdmin } from "@/lib/auth/require-lms-admin";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

export type DiplomaAdminContext = {
  user: { id: string };
  adminDb: SupabaseClient;
};

export async function requireDiplomaAdmin(
  request: Request
): Promise<DiplomaAdminContext | { error: Response }> {
  const auth = await requireLmsAdmin(request);
  if ("error" in auth) return auth;

  try {
    const adminDb = createServiceRoleClient();
    return { user: auth.user, adminDb };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Supabase service role no configurado";
    return { error: Response.json({ error: message }, { status: 500 }) };
  }
}