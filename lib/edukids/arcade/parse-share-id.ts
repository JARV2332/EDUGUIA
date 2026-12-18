/** Cuatro grupos de 5 dígitos, con la S opcional de un enlace persistente de MakeCode. */
const SHARE_ID_PATTERN = /(?:^|[^0-9A-Za-z])(S?\d{5}-\d{5}-\d{5}-\d{5})(?![0-9A-Za-z])/i;

function canonicalizeShareId(raw: string): string | null {
  const id = raw[0]?.toLowerCase() === "s" ? `S${raw.slice(1)}` : raw;
  if (!/^S?\d{5}-\d{5}-\d{5}-\d{5}$/.test(id)) return null;
  return id;
}

/**
 * Saca el ID limpio de una URL de Share, de un enlace `---run?id=` o del código con guiones.
 * Devuelve `null` si el formato no es válido.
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

/** Iframe de juego. Solo se arma si el ID ya viene normalizado. */
export function makeCodeRunSrc(shareId: string): string | null {
  const id = parseMakeCodeShareId(shareId);
  if (!id || id !== shareId) return null;
  return `https://arcade.makecode.com/---run?id=${id}`;
}
