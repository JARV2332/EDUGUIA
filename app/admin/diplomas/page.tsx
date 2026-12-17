"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Award, Copy, Download, ExternalLink, FileSpreadsheet, Upload, Ban } from "lucide-react";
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
  const data = (await res.json().catch(() => ({}))) as { error?: string; needsMigration?: boolean };
  if (data.needsMigration) {
    return "Ejecuta las migraciones 020–022 de diplomas en Supabase (o scripts/apply-diplomas-migrations.mjs).";
  }
  return data.error ?? `Error ${res.status}`;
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

  const alumnosParaGenerar = useMemo(() => {
    if (alumnosImportados.length > 0) return alumnosImportados;
    return null;
  }, [alumnosImportados]);

  const load = async () => {
    setLoading(true);
    const [pRes, cRes] = await Promise.all([
      fetch("/api/admin/diplomas/plantillas"),
      fetch("/api/admin/diplomas/certificados?limit=50"),
    ]);
    if (!pRes.ok) setError(await readError(pRes));
    else {
      const pData = (await pRes.json()) as { plantillas?: Plantilla[] };
      setPlantillas(pData.plantillas ?? []);
      if (!plantillaId && pData.plantillas?.[0]) setPlantillaId(pData.plantillas[0].id);
    }
    if (cRes.ok) {
      const cData = (await cRes.json()) as { certificados?: Certificado[] };
      setCertificados(cData.certificados ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const subirPlantilla = async () => {
    if (!archivoPlantilla) {
      setError("Selecciona la imagen o PDF exportado como imagen del diploma.");
      return;
    }
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.append("file", archivoPlantilla);
    form.append("nombre", nombrePlantilla);
    const res = await fetch("/api/admin/diplomas/plantillas", { method: "POST", body: form });
    setBusy(false);
    if (!res.ok) {
      setError(await readError(res));
      return;
    }
    setMessage("Plantilla subida. El sistema colocará nombre, curso y QR automáticamente.");
    setArchivoPlantilla(null);
    await load();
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
    if (!plantillaId) {
      setError("Elige una plantilla.");
      return;
    }
    if (!curso.trim()) {
      setError("Indica el curso.");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage("Generando diplomas (PNG, PDF y QR)… puede tardar un poco.");

    const payload: Record<string, unknown> = {
      plantilla_id: plantillaId,
      curso_por_defecto: curso,
      fecha_emision: fecha,
    };
    if (alumnosParaGenerar?.length) payload.alumnos = alumnosParaGenerar;
    else payload.lista_alumnos = lista;

    const res = await fetch("/api/admin/diplomas/generar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      count?: number;
      errores?: string[];
      error?: string;
    };
    setBusy(false);
    if (!res.ok) {
      setError(await readError(res));
      return;
    }
    const warn = data.errores?.length ? ` Algunos archivos fallaron: ${data.errores.slice(0, 2).join("; ")}` : "";
    setMessage(`Listo: ${data.count ?? 0} diplomas con QR, PNG y PDF.${warn}`);
    setLista("");
    setAlumnosImportados([]);
    setArchivoLista(null);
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
          y QR incrustados, con posición automática según el tamaño del arte.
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
            <CardDescription>PNG, JPG o PDF (primera página). El nombre, curso y QR se colocan solos.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input value={nombrePlantilla} onChange={(e) => setNombrePlantilla(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Imagen del diploma</Label>
              <Input
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf,.pdf"
                onChange={(e) => setArchivoPlantilla(e.target.files?.[0] ?? null)}
              />
            </div>
            <Button type="button" disabled={busy} onClick={() => void subirPlantilla()}>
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