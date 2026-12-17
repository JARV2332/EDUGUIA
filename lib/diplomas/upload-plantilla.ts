import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { publicStorageUrl } from "@/lib/landing/get-galeria";

const MAX_BYTES = 8 * 1024 * 1024;

const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

function fileExtension(name: string): string {
  return name.split(".").pop()?.toLowerCase() || "png";
}

function isPdf(file: File): boolean {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

function isImageFile(file: File): boolean {
  const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
  if (allowed.has(file.type)) return true;
  const ext = fileExtension(file.name);
  return ext in MIME_BY_EXT;
}

async function pdfFirstPageToPng(buffer: Buffer): Promise<Buffer> {
  try {
    const { default: sharp } = await import("sharp");
    return await sharp(buffer, { density: 200, pages: 1 }).png().toBuffer();
  } catch {
    throw new Error(
      "No pudimos convertir el PDF. Sube PNG/JPG del diploma o exporta la primera página como imagen."
    );
  }
}

async function fileToPngBuffer(file: File): Promise<Buffer> {
  const buffer = Buffer.from(await file.arrayBuffer());
  if (isPdf(file)) return pdfFirstPageToPng(buffer);
  if (!isImageFile(file)) {
    throw new Error("Usa una imagen JPG, PNG, WebP o un PDF del diploma.");
  }
  return buffer;
}

export async function uploadDiplomaPlantilla(file: File): Promise<{ url: string; path: string }> {
  if (file.size > MAX_BYTES) {
    throw new Error("La plantilla no puede superar 8 MB.");
  }

  const buffer = await fileToPngBuffer(file);
  const ext = isPdf(file) || !MIME_BY_EXT[fileExtension(file.name)] ? "png" : fileExtension(file.name);
  const contentType = MIME_BY_EXT[ext] ?? "image/png";
  const path = `diplomas/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

  const supabase = createServiceRoleClient();
  const { error } = await supabase.storage.from("landing-media").upload(path, buffer, {
    contentType,
    upsert: false,
  });

  if (error) throw new Error(error.message);
  return { path, url: publicStorageUrl(path) };
}