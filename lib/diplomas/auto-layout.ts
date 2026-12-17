/** Ajustes desde el editor del admin (opcional por plantilla). */
export type DiplomaLayoutOverrides = Partial<{
  soloNombre: boolean;
  nombreY: number;
  nombreFontRatio: number;
  qrSizeRatio: number;
  qrMarginX: number;
  qrMarginY: number;
}>;

export const DEFAULT_LAYOUT_OVERRIDES: DiplomaLayoutOverrides = {
  nombreY: 0.36,
  nombreFontRatio: 0.052,
  qrSizeRatio: 0.07,
  qrMarginX: 0.03,
  qrMarginY: 0.038,
};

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
    nombreY: landscape ? 0.36 : 0.38,
    cursoY: 0.54,
    fechaY: landscape ? 0.62 : 0.64,
    nombreFontRatio: Math.min(0.062, (base * 0.062) / width),
    cursoFontRatio: Math.min(0.032, (base * 0.032) / width),
    fechaFontRatio: Math.min(0.024, (base * 0.024) / width),
    qrSizeRatio: 0.07,
    qrMarginX: 0.032,
    qrMarginY: 0.04,
  };
}

export function applyLayoutOverrides(
  width: number,
  height: number,
  overrides?: DiplomaLayoutOverrides | null
): DiplomaLayout {
  const base = computeAutoLayout(width, height);
  if (!overrides) return base;
  return {
    ...base,
    ...Object.fromEntries(
      Object.entries(overrides).filter(([, v]) => v !== undefined && v !== null)
    ),
  } as DiplomaLayout;
}

export function escapeSvgText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
