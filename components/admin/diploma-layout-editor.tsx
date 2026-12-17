"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  DEFAULT_LAYOUT_OVERRIDES,
  type DiplomaLayoutOverrides,
} from "@/lib/diplomas/auto-layout";

const STORAGE_PREFIX = "edukids-diploma-layout:";

function loadLayout(plantillaId: string): DiplomaLayoutOverrides {
  if (typeof window === "undefined") return { ...DEFAULT_LAYOUT_OVERRIDES };
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + plantillaId);
    if (raw) return { ...DEFAULT_LAYOUT_OVERRIDES, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return { ...DEFAULT_LAYOUT_OVERRIDES };
}

function saveLayout(plantillaId: string, layout: DiplomaLayoutOverrides) {
  localStorage.setItem(STORAGE_PREFIX + plantillaId, JSON.stringify(layout));
}

export function useDiplomaLayout(plantillaId: string) {
  const [layout, setLayout] = useState<DiplomaLayoutOverrides>(() =>
    plantillaId ? loadLayout(plantillaId) : { ...DEFAULT_LAYOUT_OVERRIDES }
  );

  useEffect(() => {
    if (plantillaId) setLayout(loadLayout(plantillaId));
  }, [plantillaId]);

  const update = useCallback(
    (patch: Partial<DiplomaLayoutOverrides>) => {
      setLayout((prev) => {
        const next = { ...prev, ...patch };
        if (plantillaId) saveLayout(plantillaId, next);
        return next;
      });
    },
    [plantillaId]
  );

  const reset = useCallback(() => {
    const base = { ...DEFAULT_LAYOUT_OVERRIDES };
    setLayout(base);
    if (plantillaId) saveLayout(plantillaId, base);
  }, [plantillaId]);

  return { layout, update, reset };
}

type Props = {
  plantillaId: string;
  layout: DiplomaLayoutOverrides;
  update: (patch: Partial<DiplomaLayoutOverrides>) => void;
  reset: () => void;
  previewNombre: string;
  busy: boolean;
  onPreviewNombreChange: (v: string) => void;
};

export function DiplomaLayoutEditor({
  plantillaId,
  layout,
  update,
  reset,
  previewNombre,
  busy,
  onPreviewNombreChange,
}: Props) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);

  const runPreview = async () => {
    if (!plantillaId) return;
    setPreviewBusy(true);
    setPreviewUrl(null);
    try {
      const res = await fetch("/api/admin/diplomas/vista-previa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plantilla_id: plantillaId,
          alumno_nombre: previewNombre.trim() || "Nombre de alumno",
          layout,
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        alert(text.slice(0, 200) || "No se pudo generar la vista previa.");
        return;
      }
      const blob = await res.blob();
      setPreviewUrl(URL.createObjectURL(blob));
    } finally {
      setPreviewBusy(false);
    }
  };

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (!plantillaId) {
    return (
      <p className="text-sm text-muted-foreground">Sube o selecciona una plantilla para ajustar el diseño.</p>
    );
  }

  return (
    <div className="space-y-4 rounded-lg border border-dashed p-4">
      <div>
        <h3 className="font-semibold">Ajuste visual del diploma</h3>
        <p className="text-xs text-muted-foreground">
          Solo nombre + QR pequeño. Mueve los controles, genera vista previa y luego genera o regenera certificados.
        </p>
      </div>

      <div className="space-y-2">
        <Label>Nombre de prueba</Label>
        <Input value={previewNombre} onChange={(e) => onPreviewNombreChange(e.target.value)} placeholder="Isabel" />
      </div>

      <div className="space-y-3">
        <div>
          <Label className="text-xs">Altura del nombre ({Math.round((layout.nombreY ?? 0.36) * 100)} %)</Label>
          <Slider
            min={28}
            max={50}
            step={1}
            value={[Math.round((layout.nombreY ?? 0.36) * 100)]}
            onValueChange={([v]) => update({ nombreY: v / 100 })}
            disabled={busy}
          />
        </div>
        <div>
          <Label className="text-xs">Tamaño del nombre</Label>
          <Slider
            min={3}
            max={8}
            step={1}
            value={[Math.round((layout.nombreFontRatio ?? 0.052) * 100)]}
            onValueChange={([v]) => update({ nombreFontRatio: v / 100 })}
            disabled={busy}
          />
        </div>
        <div>
          <Label className="text-xs">Tamaño del QR</Label>
          <Slider
            min={4}
            max={12}
            step={1}
            value={[Math.round((layout.qrSizeRatio ?? 0.07) * 100)]}
            onValueChange={([v]) => update({ qrSizeRatio: v / 100 })}
            disabled={busy}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" size="sm" disabled={busy || previewBusy} onClick={() => void runPreview()}>
          {previewBusy ? "Generando…" : "Vista previa"}
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={reset}>
          Restablecer
        </Button>
      </div>

      {previewUrl && (
        <img
          src={previewUrl}
          alt="Vista previa del diploma"
          className="w-full rounded-md border shadow-sm"
        />
      )}
    </div>
  );
}

export type { DiplomaLayoutOverrides };