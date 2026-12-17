export type AlumnoDiplomaRow = {
  alumno_nombre: string;
  curso_nombre: string;
};

/** Una línea por alumno. Formato: "Nombre" o "Nombre | Curso" o "Nombre; Curso" */
export function parseListaAlumnos(text: string, cursoPorDefecto: string): AlumnoDiplomaRow[] {
  const defaultCourse = cursoPorDefecto.trim();
  if (!defaultCourse) return [];

  const rows: AlumnoDiplomaRow[] = [];
  const seen = new Set<string>();

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    let nombre = line;
    let curso = defaultCourse;

    if (line.includes("|")) {
      const [a, b] = line.split("|").map((s) => s.trim());
      if (a) nombre = a;
      if (b) curso = b;
    } else if (line.includes(";")) {
      const [a, b] = line.split(";").map((s) => s.trim());
      if (a) nombre = a;
      if (b) curso = b;
    } else if (line.includes("\t")) {
      const [a, b] = line.split("\t").map((s) => s.trim());
      if (a) nombre = a;
      if (b) curso = b;
    }

    nombre = nombre.trim();
    curso = curso.trim() || defaultCourse;
    if (!nombre) continue;

    const key = `${nombre.toLowerCase()}|${curso.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({ alumno_nombre: nombre, curso_nombre: curso });
  }

  return rows;
}