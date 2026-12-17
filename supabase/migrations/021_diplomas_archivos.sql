-- Archivos generados (PNG/PDF) por certificado

ALTER TABLE public.diploma_certificados
  ADD COLUMN IF NOT EXISTS imagen_generada_url TEXT,
  ADD COLUMN IF NOT EXISTS pdf_generado_url TEXT;