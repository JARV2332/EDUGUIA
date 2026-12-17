import { certificadoPublicUrl } from "@/lib/diplomas/urls";
import { computeAutoLayout, escapeSvgText } from "@/lib/diplomas/auto-layout";

export type RenderDiplomaInput = {
  plantillaUrl: string;
  token: string;
  alumnoNombre: string;
  cursoNombre: string;
  fechaEmision: string;
};

function formatFecha(iso: string): string {
  try {
    return new Date(iso + "T12:00:00").toLocaleDateString("es-GT", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

async function fetchTemplateBuffer(url: string): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("No se pudo cargar la plantilla del diploma.");
  return Buffer.from(await res.arrayBuffer());
}

export async function renderDiplomaPng(input: RenderDiplomaInput): Promise<Buffer> {
  const { default: sharp } = await import("sharp");
  const QRCode = await import("qrcode");

  const template = await fetchTemplateBuffer(input.plantillaUrl);
  const meta = await sharp(template).metadata();
  const width = meta.width ?? 1600;
  const height = meta.height ?? 1131;
  const layout = computeAutoLayout(width, height);

  const nombreSize = Math.round(width * layout.nombreFontRatio);
  const cursoSize = Math.round(width * layout.cursoFontRatio);
  const fechaSize = Math.round(width * layout.fechaFontRatio);
  const fechaText = formatFecha(input.fechaEmision);

  const textSvg = `
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .nombre { font-family: Arial, Helvetica, sans-serif; font-weight: 700; fill: #1a4d7a; }
    .curso { font-family: Arial, Helvetica, sans-serif; font-weight: 600; fill: #0f766e; }
    .fecha { font-family: Arial, Helvetica, sans-serif; font-weight: 500; fill: #475569; }
  </style>
  <text x="50%" y="${height * layout.nombreY}" text-anchor="middle" class="nombre" font-size="${nombreSize}px">${escapeSvgText(input.alumnoNombre)}</text>
  <text x="50%" y="${height * layout.cursoY}" text-anchor="middle" class="curso" font-size="${cursoSize}px">${escapeSvgText(input.cursoNombre)}</text>
  <text x="50%" y="${height * layout.fechaY}" text-anchor="middle" class="fecha" font-size="${fechaSize}px">${escapeSvgText(fechaText)}</text>
</svg>`;

  const qrSize = Math.round(width * layout.qrSizeRatio);
  const qrPng = await QRCode.toBuffer(certificadoPublicUrl(input.token), {
    type: "png",
    width: qrSize,
    margin: 1,
    color: { dark: "#1a4d7a", light: "#ffffff" },
  });

  const qrLeft = Math.round(width * (1 - layout.qrMarginX) - qrSize);
  const qrTop = Math.round(height * (1 - layout.qrMarginY) - qrSize);

  return sharp(template)
    .composite([
      { input: Buffer.from(textSvg), top: 0, left: 0 },
      { input: qrPng, top: qrTop, left: qrLeft },
    ])
    .png()
    .toBuffer();
}

export async function renderDiplomaPdf(pngBuffer: Buffer, alumnoNombre: string): Promise<Buffer> {
  const { default: sharp } = await import("sharp");
  const { jsPDF } = await import("jspdf");

  const meta = await sharp(pngBuffer).metadata();
  const w = meta.width ?? 1600;
  const h = meta.height ?? 1131;
  const orientation = w >= h ? "landscape" : "portrait";
  const doc = new jsPDF({ orientation, unit: "px", format: [w, h] });
  const dataUrl = `data:image/png;base64,${pngBuffer.toString("base64")}`;
  doc.addImage(dataUrl, "PNG", 0, 0, w, h);
  doc.setProperties({ title: `Diploma EduKids — ${alumnoNombre}` });
  return Buffer.from(doc.output("arraybuffer"));
}