import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { publicStorageUrl } from "@/lib/landing/get-galeria";

export async function uploadDiplomaAsset(
  certificadoId: string,
  kind: "png" | "pdf",
  buffer: Buffer
): Promise<string> {
  const path = `diplomas/generados/${certificadoId}.${kind}`;
  const contentType = kind === "png" ? "image/png" : "application/pdf";
  const supabase = createServiceRoleClient();
  const { error } = await supabase.storage.from("landing-media").upload(path, buffer, {
    contentType,
    upsert: true,
  });
  if (error) throw new Error(error.message);
  return publicStorageUrl(path);
}