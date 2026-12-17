/** Posiciones relativas (0–1) calculadas según proporción del arte del diploma. */
export type DiplomaLayout = {
  nombreY: number;
  cursoY: number;
  fechaY: number;
  nombreFontRatio: number;
  cursoFontRatio: number;
  fechaFontRatio: number;
  qrSizeRatio: number;
  qrMarginX: number;
  qrMarginY: number;
};

/** Ajuste automático: centra textos y QR abajo a la derecha según tamaño de imagen. */
export function computeAutoLayout(width: number, height: number): DiplomaLayout {
  const landscape = width >= height;
  const base = landscape ? height : width;

  return {
    nombreY: 0.44,
    cursoY: 0.54,
    fechaY: landscape ? 0.62 : 0.64,
    nombreFontRatio: Math.min(0.055, (base * 0.055) / width),
    cursoFontRatio: Math.min(0.032, (base * 0.032) / width),
    fechaFontRatio: Math.min(0.024, (base * 0.024) / width),
    qrSizeRatio: 0.16,
    qrMarginX: 0.04,
    qrMarginY: 0.05,
  };
}

export function escapeSvgText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}