export const runtime = "nodejs";

import { requireLmsAdmin } from "@/lib/auth/require-lms-admin";
import { parseAlumnosFromFile } from "@/lib/diplomas/parse-archivo-alumnos";

export async function POST(request: Request) {
  const auth = await requireLmsAdmin(request);
  if ("error" in auth) return auth.error;

  const form = await request.formData();
  const file = form.get("file");
  const cursoDefault = String(form.get("curso_por_defecto") ?? "").trim();

  if (!(file instanceof File)) {
    return Response.json({ error: "Sube un archivo CSV o Excel (.xlsx)." }, { status: 400 });
  }
  if (!cursoDefault) {
    return Response.json({ error: "Indica el curso por defecto." }, { status: 400 });
  }

  try {
    const alumnos = await parseAlumnosFromFile(file, cursoDefault);
    if (alumnos.length === 0) {
      return Response.json({ error: "No se encontraron alumnos en el archivo." }, { status: 400 });
    }
    return Response.json({ count: alumnos.length, alumnos });
  } catch (err) {
    const message = err instanceof Error ? err.message : "No se pudo leer el archivo";
    return Response.json({ error: message }, { status: 400 });
  }
}