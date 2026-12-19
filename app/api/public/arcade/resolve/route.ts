export const runtime = "nodejs";

import { resolveMakeCodeArcadeShareId } from "@/lib/edukids/arcade/resolve-share-server";

export async function POST(request: Request) {
  let body: { url?: string };
  try {
    body = (await request.json()) as { url?: string };
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const url = body.url?.trim();
  if (!url) {
    return Response.json({ error: "Falta la URL de Share." }, { status: 400 });
  }

  try {
    const shareId = await resolveMakeCodeArcadeShareId(url);
    if (!shareId) {
      return Response.json(
        {
          error:
            "No reconocemos ese enlace. Usa un Share de MakeCode Arcade (makecode.com/_… o código 09729-97011-49128-49398).",
        },
        { status: 400 }
      );
    }
    return Response.json({ shareId });
  } catch {
    return Response.json({ error: "No se pudo resolver el enlace de MakeCode." }, { status: 502 });
  }
}