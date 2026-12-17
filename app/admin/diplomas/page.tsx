"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Award, Copy, Download, ExternalLink, FileSpreadsheet, Upload, Ban, RefreshCw } from "lucide-react";
import { DiplomaLayoutEditor, useDiplomaLayout } from "@/components/admin/diploma-layout-editor";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";

type Plantilla = {
  id: string;
  nombre: string;
  imagen_url: string;
  activa: boolean;
};

type Certificado = {
  id: string;
  token: string;
  alumno_nombre: string;
  curso_nombre: string;
  fecha_emision: string;
  revocado: boolean;
  imagen_generada_url?: string | null;
  pdf_generado_url?: string | null;
  url_validacion: string;
};

type AlumnoRow = { alumno_nombre: string; curso_nombre: string };

async function readError(res: Response) {
  const text = await res.text();
  try {
    const data = JSON.parse(text) as { error?: string; needsMigration?: boolean };
    if (data.needsMigration) {
      return "Ejecuta las migraciones 020–022 de diplomas en Supabase (o npm run diplomas:migrate).";
    }
    if (data.error) return data.error;
  } catch {
    if (text.trim()) return text.slice(0, 300);
  }
  return `Error ${res.status}`;
}

export default function AdminDiplomasPage() {
  const [plantillas, setPlantillas] = useState<Plantilla[]>([]);
  const [certificados, setCertificados] = useState<Certificado[]>([]);
  const [plantillaId, setPlantillaId] = useState("");
  const [nombrePlantilla, setNombrePlantilla] = useState("Diploma EduKids");
  const [archivoPlantilla, setArchivoPlantilla] = useState<File | null>(null);
  const [curso, setCurso] = useState("");
  const [lista, setLista] = useState("");
  const [alumnosImportados, setAlumnosImportados] = useState<AlumnoRow[]>([]);
  const [archivoLista, setArchivoLista] = useState<File | null>(null);
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewNombre, setPreviewNombre] = useState("Nombre de alumno");
  const { layout, update, reset } = useDiplomaLayout(plantillaId);

  const alumnosParaGenerar = useMemo(() => {
    if (alumnosImportados.length > 0) return alumnosImportados;
    return null;
  }, [alumnosImportados]);

  const load = async () => {
    setLoading(true);
    setError(null);
    const [pRes, cRes] = await Promise.all([
      fetch("/api/admin/diplomas/plantillas"),
      fetch("/api/admin/diplomas/certificados?limit=50"),
    ]);
    if (!pRes.ok) {
      setError(`Plantillas: ${await readError(pRes)}`);
    } else {
      const pData = (await pRes.json()) as { plantillas?: Plantilla[] };
      setPlantillas(pData.plantillas ?? []);
      if (!plantillaId && pData.plantillas?.[0]) setPlantillaId(pData.plantillas[0].id);
    }
    if (!cRes.ok) {
      const certErr = await readError(cRes);
      setError((prev) => prev ?? `Certificados: ${certErr}`);
    } else {
      const cData = (await cRes.json()) as { certificados?: Certificado[] };
      setCertificados(cData.certificados ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Sube la plantilla y devuelve el id; null si falla. */
  const subirPlantilla = async (silent?: boolean): Promise<string | null> => {
    if (!archivoPlantilla) {
      if (!silent) setError("Selecciona la imagen o PDF del diploma.");
      return null;
    }
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.append("file", archivoPlantilla);
    form.append("nombre", nombrePlantilla.trim() || "Plantilla diploma");
    const res = await fetch("/api/admin/diplomas/plantillas", { method: "POST", body: form });
    setBusy(false);
    if (!res.ok) {
      setError(await readError(res));
      return null;
    }
    const data = (await res.json()) as { plantilla?: Plantilla };
    const id = data.plantilla?.id ?? null;
    if (data.plantilla) {
      setPlantillas((prev) => [data.plantilla!, ...prev.filter((p) => p.id !== data.plantilla!.id)]);
      if (id) setPlantillaId(id);
    }
    if (!silent) {
      setMessage("Plantilla subida. Al generar solo se agrega el nombre del alumno y el QR de validación.");
    }
    setArchivoPlantilla(null);
    if (!id) await load();
    return id;
  };

  const ensurePlantillaId = async (): Promise<string | null> => {
    if (plantillaId) return plantillaId;
    if (plantillas[0]?.id) {
      setPlantillaId(plantillas[0].id);
      return plantillas[0].id;
    }
    if (archivoPlantilla) {
      setMessage("Subiendo plantilla automáticamente…");
      return subirPlantilla(true);
    }
    return null;
  };

  const importarArchivo = async () => {
    if (!archivoLista) {
      setError("Elige un CSV o Excel (.xlsx).");
      return;
    }
    if (!curso.trim()) {
      setError("Indica el curso por defecto.");
      return;
    }
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.append("file", archivoLista);
    form.append("curso_por_defecto", curso);
    const res = await fetch("/api/admin/diplomas/importar", { method: "POST", body: form });
    const data = (await res.json()) as { alumnos?: AlumnoRow[]; count?: number };
    setBusy(false);
    if (!res.ok) {
      setError(await readError(res));
      return;
    }
    setAlumnosImportados(data.alumnos ?? []);
    setMessage(`Importados ${data.count ?? 0} alumnos desde el archivo.`);
  };

  const generarLote = async () => {
    if (!curso.trim()) {
      setError("Indica el curso.");
      return;
    }
    const tieneAlumnos =
      (alumnosParaGenerar?.length ?? 0) > 0 || lista.trim().split(/\r?\n/).some((l) => l.trim());
    if (!tieneAlumnos) {
      setError("Agrega al menos un nombre de alumno (pega la lista o importa CSV/Excel).");
      return;
    }

    const idPlantilla = await ensurePlantillaId();
    if (!idPlantilla) {
      setError(
        "Falta la plantilla: en el paso 1 elige la imagen del diploma y pulsa «Subir plantilla», o deja el archivo elegido y vuelve a generar (se sube solo)."
      );
      return;
    }

    setBusy(true);
    setError(null);
    setMessage("Generando diplomas (PNG, PDF y QR)… puede tardar un poco.");

    const payload: Record<string, unknown> = {
      plantilla_id: idPlantilla,
      curso_por_defecto: curso,
      fecha_emision: fecha,
    };
    if (alumnosParaGenerar?.length) payload.alumnos = alumnosParaGenerar;
    else payload.lista_alumnos = lista;
    payload.layout = layout;

    const res = await fetch("/api/admin/diplomas/generar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setBusy(false);
    if (!res.ok) {
      setError(`Generación: ${await readError(res)}`);
      return;
    }
    const data = (await res.json()) as {
      count?: number;
      errores?: string[];
      error?: string;
    };
    const warn = data.errores?.length ? ` Algunos archivos fallaron: ${data.errores.slice(0, 2).join("; ")}` : "";
    setMessage(`Listo: ${data.count ?? 0} diplomas con QR, PNG y PDF.${warn}`);
    setLista("");
    setAlumnosImportados([]);
    setArchivoLista(null);
    await load();
  };

  const regenerarCert = async (cert: Certificado) => {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/diplomas/certificados/${cert.id}/regenerar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ layout }),
    });
    setBusy(false);
    if (!res.ok) {
      setError(`Regenerar: ${await readError(res)}`);
      return;
    }
    setMessage(`Diploma de ${cert.alumno_nombre} actualizado con el diseño actual.`);
    await load();
  };

  const toggleRevocar = async (cert: Certificado) => {
    const revocado = !cert.revocado;
    if (revocado && !confirm(`¿Revocar el diploma de ${cert.alumno_nombre}?`)) return;
    setBusy(true);
    const res = await fetch(`/api/admin/diplomas/certificados/${cert.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ revocado }),
    });
    setBusy(false);
    if (!res.ok) {
      setError(await readError(res));
      return;
    }
    setMessage(revocado ? "Diploma revocado." : "Diploma restaurado.");
    await load();
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Enlace copiado.");
    } catch {
      setError("No se pudo copiar.");
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const descargarZip = async () => {
    const ids = [...selectedIds];
    if (ids.length === 0) {
      setError("Marca al menos un certificado para el ZIP.");
      return;
    }
    setBusy(true);
    const res = await fetch("/api/admin/diplomas/descargar-zip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    setBusy(false);
    if (!res.ok) {
      setError(await readError(res));
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "diplomas-edukids.zip";
    a.click();
    URL.revokeObjectURL(url);
    setMessage("ZIP descargado.");
  };

  return (
    <div className="p-6 lg:p-8">
      <header className="mb-8">
        <h1 className="flex items-center gap-2 text-3xl font-bold">
          <Award className="h-8 w-8 text-primary" />
          Diplomas y certificados
        </h1>
        <p className="mt-2 max-w-3xl text-muted-foreground">
          Sube el arte del diploma (imagen). Importa alumnos por CSV/Excel o pegando nombres. Se generan PNG y PDF con nombre
          Solo se imprime el nombre del alumno y un QR pequeño de validación; curso y fecha quedan en tu plantilla.
        </p>
      </header>

      {(error || message) && (
        <div
          className={`mb-6 rounded-lg border px-4 py-3 text-sm ${
            error ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-primary/20 bg-primary/5"
          }`}
        >
          {error || message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>1. Plantilla (arte del diploma)</CardTitle>
            <CardDescription>PNG o JPG con el texto del curso ya incluido. Solo agregamos el nombre y el QR.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Nombre de la plantilla</Label>
              <Input
                value={nombrePlantilla}
                onChange={(e) => setNombrePlantilla(e.target.value)}
                placeholder="Ej. Diploma Robotica 2026"
              />
              <p className="text-xs text-muted-foreground">
                Etiqueta interna del diseño. Los nombres de alumnos van en el paso 2.
              </p>
            </div>
            <div className="space-y-2">
              <Label>Imagen del diploma</Label>
              <Input
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf,.pdf"
                onChange={(e) => setArchivoPlantilla(e.target.files?.[0] ?? null)}
              />
            </div>
            {!plantillaId && archivoPlantilla && (
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-900 dark:text-amber-100">
                Archivo listo. Pulsa <strong>Subir plantilla</strong> o usa <strong>Generar</strong> (la sube automáticamente).
              </p>
            )}
            {plantillaId && (
              <p className="text-sm text-primary">Plantilla activa seleccionada. Puedes generar diplomas.</p>
            )}
            <Button type="button" disabled={busy || !archivoPlantilla} onClick={() => void subirPlantilla()}>
              <Upload className="mr-2 h-4 w-4" />
              Subir plantilla
            </Button>
            {plantillas.length > 0 && (
              <ul className="space-y-2 pt-2">
                {plantillas.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-md border p-2">
                    <img src={p.imagen_url} alt="" className="h-12 w-20 rounded object-cover" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{p.nombre}</p>
                      <Button type="button" variant={plantillaId === p.id ? "default" : "outline"} size="sm" className="mt-1" onClick={() => setPlantillaId(p.id)}>
                        {plantillaId === p.id ? "Seleccionada" : "Usar"}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. Alumnos y generación</CardTitle>
            <CardDescription>CSV/Excel: columna 1 = nombre, columna 2 = curso (opcional).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Curso por defecto</Label>
              <Input value={curso} onChange={(e) => setCurso(e.target.value)} placeholder="Robótica preescolar 2026" />
            </div>
            <div className="space-y-2">
              <Label>Fecha de emisión</Label>
              <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
            </div>
            <div className="space-y-2 rounded-md border p-3">
              <Label className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4" />
                Importar CSV / Excel
              </Label>
              <Input type="file" accept=".csv,.xlsx,.xls,text/csv" onChange={(e) => setArchivoLista(e.target.files?.[0] ?? null)} />
              <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => void importarArchivo()}>
                Leer archivo
              </Button>
              {alumnosImportados.length > 0 && (
                <p className="text-xs text-muted-foreground">{alumnosImportados.length} alumnos listos para generar.</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>O pegar nombres (uno por línea)</Label>
              <Textarea
                rows={6}
                placeholder={"María López\nJuan Pérez"}
                value={lista}
                onChange={(e) => setLista(e.target.value)}
                disabled={alumnosImportados.length > 0}
              />
            </div>
            <Button type="button" disabled={busy} onClick={() => void generarLote()}>
              Generar PNG + PDF + QR
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>3. Editor visual</CardTitle>
          <CardDescription>Ajusta posición del nombre y tamaño del QR. Usa vista previa antes de generar.</CardDescription>
        </CardHeader>
        <CardContent>
          <DiplomaLayoutEditor
            plantillaId={plantillaId}
            layout={layout}
            update={update}
            reset={reset}
            previewNombre={previewNombre}
            busy={busy}
            onPreviewNombreChange={setPreviewNombre}
          />
        </CardContent>
      </Card>

      <Card className="mt-8">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
          <div>
            <CardTitle>Certificados</CardTitle>
            <CardDescription>Descarga masiva, validación pública y revocación.</CardDescription>
          </div>
          <Button type="button" variant="outline" disabled={busy || selectedIds.size === 0} onClick={() => void descargarZip()}>
            <Download className="mr-2 h-4 w-4" />
            ZIP seleccionados
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-muted-foreground">Cargando…</p>
          ) : certificados.length === 0 ? (
            <p className="text-muted-foreground">Aún no hay certificados.</p>
          ) : (
            <ul className="space-y-3">
              {certificados.map((c) => (
                <li key={c.id} className={`rounded-lg border p-3 ${c.revocado ? "opacity-60" : ""}`}>
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-3">
                      <Checkbox checked={selectedIds.has(c.id)} onCheckedChange={() => toggleSelect(c.id)} aria-label={`Seleccionar ${c.alumno_nombre}`} />
                      <div>
                        <p className="font-medium">{c.alumno_nombre}</p>
                        <p className="text-sm text-muted-foreground">{c.curso_nombre}</p>
                        <div className="mt-1 flex flex-wrap gap-2">
                          {c.revocado ? <Badge variant="destructive">Revocado</Badge> : <Badge variant="default">Válido</Badge>}
                          {c.pdf_generado_url && <Badge variant="outline">PDF</Badge>}
                          {c.imagen_generada_url && <Badge variant="outline">PNG</Badge>}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => void copy(c.url_validacion)}>
                        <Copy className="mr-1 h-3.5 w-3.5" />
                        Enlace
                      </Button>
                      <Button asChild variant="secondary" size="sm">
                        <Link href={`/certificado/${c.token}`} target="_blank">
                          <ExternalLink className="mr-1 h-3.5 w-3.5" />
                          Validar
                        </Link>
                      </Button>
                      {c.pdf_generado_url && (
                        <Button asChild variant="outline" size="sm">
                          <a href={c.pdf_generado_url} target="_blank" rel="noopener noreferrer">
                            PDF
                          </a>
                        </Button>
                      )}
                      {c.imagen_generada_url && (
                        <Button asChild variant="outline" size="sm">
                          <a href={c.imagen_generada_url} target="_blank" rel="noopener noreferrer">
                            PNG
                          </a>
                        </Button>
                      )}
                      <img src={`/api/public/certificado/${c.token}/qr`} alt="" width={40} height={40} className="rounded border" />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        title="Volver a generar PNG/PDF con el diseño del editor"
                        onClick={() => void regenerarCert(c)}
                      >
                        <RefreshCw className="mr-1 h-3.5 w-3.5" />
                        Rediseñar
                      </Button>
                      <Button type="button" variant={c.revocado ? "secondary" : "destructive"} size="sm" disabled={busy} onClick={() => void toggleRevocar(c)}>
                        <Ban className="mr-1 h-3.5 w-3.5" />
                        {c.revocado ? "Restaurar" : "Revocar"}
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}