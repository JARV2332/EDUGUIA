import { parseMakeCodeShareId } from "@/lib/edukids/arcade/parse-share-id";
import { ArcadeInputError } from "@/lib/edukids/arcade/errors";

/** Obtiene el ID de Arcade (con guiones) listo para iframe, desde cualquier formato de Share. */
export async function resolveShareUrlForArcade(shareUrl: string): Promise<string> {
  const direct = parseMakeCodeShareId(shareUrl);
  if (direct) return direct;

  const res = await fetch("/api/public/arcade/resolve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: shareUrl }),
  });

  const data = (await res.json().catch(() => ({}))) as { shareId?: string; error?: string };
  if (!res.ok || !data.shareId) {
    throw new ArcadeInputError(
      data.error ?? "Pega un enlace de Share de MakeCode Arcade (makecode.com/_… o código con guiones)."
    );
  }
  return data.shareId;
}