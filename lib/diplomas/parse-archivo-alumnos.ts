import * as XLSX from "xlsx";
import type { AlumnoDiplomaRow } from "@/lib/diplomas/parse-alumnos";

function normalizeRows(raw: string[][], cursoPorDefecto: string): AlumnoDiplomaRow[] {
  const defaultCourse = cursoPorDefecto.trim();
  if (!defaultCourse) return [];

  const out: AlumnoDiplomaRow[] = [];
  const seen = new Set<string>();

  for (const cells of raw) {
    const cleaned = cells.map((c) => String(c ?? "").trim());
    if (cleaned.length === 0) continue;

    const first = cleaned[0].toLowerCase();
    if (first === "nombre" || first === "alumno" || first === "estudiante") continue;

    const nombre = cleaned[0];
    const curso = cleaned[1]?.trim() || defaultCourse;
    if (!nombre) continue;

    const key = `${nombre.toLowerCase()}|${curso.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ alumno_nombre: nombre, curso_nombre: curso });
  }

  return out;
}

export function parseAlumnosFromCsvText(text: string, cursoPorDefecto: string): AlumnoDiplomaRow[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const rows = lines.map((line) => {
    const sep = line.includes(";") ? ";" : line.includes("\t") ? "\t" : ",";
    return line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
  });
  return normalizeRows(rows, cursoPorDefecto);
}

export async function parseAlumnosFromFile(file: File, cursoPorDefecto: string): Promise<AlumnoDiplomaRow[]> {
  const name = file.name.toLowerCase();
  const buffer = await file.arrayBuffer();

  if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
    const workbook = XLSX.read(buffer, { type: "array" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<(string | number)[]>(sheet, { header: 1, defval: "" }) as string[][];
    return normalizeRows(
      rows.map((r) => r.map((c) => String(c))),
      cursoPorDefecto
    );
  }

  const text = new TextDecoder("utf-8").decode(buffer);
  return parseAlumnosFromCsvText(text, cursoPorDefecto);
}