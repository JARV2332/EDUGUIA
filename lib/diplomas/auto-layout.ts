/** Posiciones relativas (0–1) según el arte del diploma (plantilla EduKids horizontal). */
export type DiplomaLayout = {
  /** Solo nombre del alumno; curso/fecha van en el arte impreso. */
  soloNombre: boolean;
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

/**
 * Plantilla con texto fijo (curso, fecha, cuerpo): solo nombre centrado + QR pequeño abajo a la derecha.
 */
export function computeAutoLayout(width: number, height: number): DiplomaLayout {
  const landscape = width >= height;
  const base = landscape ? height : width;

  return {
    soloNombre: true,
    // Banda bajo "EXTIENDE EL PRESENTE DIPLOMA A:"
    nombreY: landscape ? 0.385 : 0.4,
    cursoY: 0.54,
    fechaY: landscape ? 0.62 : 0.64,
    nombreFontRatio: Math.min(0.062, (base * 0.062) / width),
    cursoFontRatio: Math.min(0.032, (base * 0.032) / width),
    fechaFontRatio: Math.min(0.024, (base * 0.024) / width),
    qrSizeRatio: 0.078,
    qrMarginX: 0.032,
    qrMarginY: 0.04,
  };
}

export function escapeSvgText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}