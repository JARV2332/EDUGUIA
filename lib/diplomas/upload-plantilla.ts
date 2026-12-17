import sharp from "sharp";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { publicStorageUrl } from "@/lib/landing/get-galeria";

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED_IMAGE = new Set(["image/jpeg", "image/png", "image/webp"]);

async function plantillaToPngBuffer(file: File): Promise<Buffer> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

  if (isPdf) {
    try {
      return await sharp(buffer, { density: 200, pages: 1 }).png().toBuffer();
    } catch {
      throw new Error(
        "No pudimos convertir el PDF aquí. Sube una imagen PNG/JPG del diploma o exporta la primera página del PDF como imagen."
      );
    }
  }

  if (!ALLOWED_IMAGE.has(file.type)) {
    throw new Error("Usa una imagen JPG, PNG, WebP o un PDF del diploma.");
  }
  return buffer;
}

export async function uploadDiplomaPlantilla(file: File): Promise<{ url: string; path: string }> {
  if (file.size > MAX_BYTES) {
    throw new Error("La plantilla no puede superar 8 MB.");
  }

  const buffer = await plantillaToPngBuffer(file);
  const path = `diplomas/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.png`;

  const supabase = createServiceRoleClient();
  const { error } = await supabase.storage.from("landing-media").upload(path, buffer, {
    contentType: "image/png",
    upsert: false,
  });

  if (error) throw new Error(error.message);
  return { path, url: publicStorageUrl(path) };
}
