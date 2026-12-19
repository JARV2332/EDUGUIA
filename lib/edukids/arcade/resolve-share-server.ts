import { parseMakeCodeShareId, parseMakeCodeShortSlug } from "@/lib/edukids/arcade/parse-share-id";

const ARCADE_ID_IN_PATH = /(S?\d{5}-\d{5}-\d{5}-\d{5})/i;

function canonicalizeShareId(raw: string): string | null {
  const id = raw[0]?.toLowerCase() === "s" ? `S${raw.slice(1)}` : raw;
  if (!/^S?\d{5}-\d{5}-\d{5}-\d{5}$/.test(id)) return null;
  return id;
}

/** Solo servidor: convierte share URL o slug corto en ID de Arcade para el iframe. */
export async function resolveMakeCodeArcadeShareId(input: string): Promise<string | null> {
  const direct = parseMakeCodeShareId(input);
  if (direct) return direct;

  const slug = parseMakeCodeShortSlug(input);
  if (!slug) return null;

  const res = await fetch(`https://makecode.com/_${slug}`, {
    redirect: "manual",
    headers: { "User-Agent": "EDUKIDS-Arcade/1.0" },
  });

  const locationRaw = res.headers.get("location");
  if (locationRaw) {
    let location = locationRaw;
    try {
      location = new URL(locationRaw, res.url).toString();
    } catch {
      location = locationRaw;
    }
    const fromPath = parseMakeCodeShareId(location);
    if (fromPath) return fromPath;
    const match = location.match(ARCADE_ID_IN_PATH);
    if (match?.[1]) return canonicalizeShareId(match[1]);
  }

  return null;
}