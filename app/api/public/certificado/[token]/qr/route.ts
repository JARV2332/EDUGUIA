export const runtime = "nodejs";

import QRCode from "qrcode";
import { certificadoPublicUrl } from "@/lib/diplomas/urls";

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const clean = token?.trim();
  if (!clean) return new Response("Not found", { status: 404 });

  const png = await QRCode.toBuffer(certificadoPublicUrl(clean), {
    type: "png",
    width: 280,
    margin: 1,
    color: { dark: "#1a4d7a", light: "#ffffff" },
  });

  return new Response(png, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400",
    },
  });
}