/** Cuatro grupos de 5 dígitos, con la S opcional de un enlace persistente de MakeCode. */
const SHARE_ID_PATTERN = /(?:^|[^0-9A-Za-z])(S?\d{5}-\d{5}-\d{5}-\d{5})(?![0-9A-Za-z])/i;

const SHORT_SHARE_PATTERN = /(?:makecode\.com|arcade\.makecode\.com)\/_([A-Za-z0-9]+)/i;

function canonicalizeShareId(raw: string): string | null {
  const id = raw[0]?.toLowerCase() === "s" ? `S${raw.slice(1)}` : raw;
  if (!/^S?\d{5}-\d{5}-\d{5}-\d{5}$/.test(id)) return null;
  return id;
}

/** Slug corto tipo makecode.com/_3d5htdL8oLEy */
export function parseMakeCodeShortSlug(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  let source = trimmed;
  try {
    source = decodeURIComponent(trimmed);
  } catch {
    source = trimmed;
  }
  const match = source.match(SHORT_SHARE_PATTERN);
  return match?.[1] ?? null;
}

/**
 * Saca el ID limpio de una URL de Share, de un enlace `---run?id=` o del código con guiones.
 * Devuelve `null` si el formato no es válido (puede resolverse con slug vía API).
 */
export function parseMakeCodeShareId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let source = trimmed;
  try {
    source = decodeURIComponent(trimmed);
  } catch {
    source = trimmed;
  }

  const match = source.match(SHARE_ID_PATTERN);
  if (!match?.[1]) return null;
  return canonicalizeShareId(match[1]);
}

/** Solo footer oculto + fondo embed; evita params que dejan el simulador en negro en iframes pequeños. */
const MAKECODE_RUN_EMBED = "embed=1&nofooter=1";

/** Iframe de juego Arcade. El `shareId` debe ser el ID con guiones ya resuelto. */
export function makeCodeRunSrc(shareId: string): string | null {
  const id = parseMakeCodeShareId(shareId);
  if (!id) return null;
  return `https://arcade.makecode.com/---run?id=${encodeURIComponent(id)}&${MAKECODE_RUN_EMBED}`;
}

/** Abrir el juego en pestaña nueva si el embed no carga. */
export function makeCodeRunPageUrl(shareId: string): string | null {
  const id = parseMakeCodeShareId(shareId);
  if (!id) return null;
  return `https://arcade.makecode.com/---run?id=${encodeURIComponent(id)}`;
}

/** Miniatura oficial MakeCode cuando no hay imagen propia. */
export function makeCodeThumbUrl(shareId: string): string | null {
  const id = parseMakeCodeShareId(shareId);
  if (!id) return null;
  return `https://cdn.makecode.com/api/${id}/thumb`;
}