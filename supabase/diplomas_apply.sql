-- Ejecutar en Supabase → SQL Editor (proyecto tijbsmhzszioatizjnpd)
-- O: DATABASE_URL=... npm run diplomas:migrate

-- Plantillas de diploma y certificados con token público + validación QR

CREATE TABLE IF NOT EXISTS public.diploma_plantillas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL DEFAULT 'Plantilla principal',
  imagen_url TEXT NOT NULL,
  activa BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.diploma_certificados (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token TEXT NOT NULL UNIQUE,
  plantilla_id UUID NOT NULL REFERENCES public.diploma_plantillas(id) ON DELETE RESTRICT,
  alumno_nombre TEXT NOT NULL,
  curso_nombre TEXT NOT NULL,
  fecha_emision DATE NOT NULL DEFAULT CURRENT_DATE,
  revocado BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_diploma_certificados_token ON public.diploma_certificados(token);
CREATE INDEX IF NOT EXISTS idx_diploma_certificados_created ON public.diploma_certificados(created_at DESC);

ALTER TABLE public.diploma_plantillas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diploma_certificados ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.diploma_plantillas TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.diploma_certificados TO authenticated;

DROP POLICY IF EXISTS "diploma_plantillas_admin" ON public.diploma_plantillas;
CREATE POLICY "diploma_plantillas_admin" ON public.diploma_plantillas
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "diploma_certificados_admin" ON public.diploma_certificados;
CREATE POLICY "diploma_certificados_admin" ON public.diploma_certificados
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE OR REPLACE FUNCTION public.get_diploma_by_token(p_token TEXT)
RETURNS TABLE (
  certificado_id UUID,
  alumno_nombre TEXT,
  curso_nombre TEXT,
  fecha_emision DATE,
  plantilla_imagen_url TEXT,
  revocado BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.id,
    c.alumno_nombre,
    c.curso_nombre,
    c.fecha_emision,
    p.imagen_url,
    c.revocado
  FROM public.diploma_certificados c
  INNER JOIN public.diploma_plantillas p ON p.id = c.plantilla_id
  WHERE c.token = p_token
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_diploma_by_token(TEXT) TO anon, authenticated;

ALTER TABLE public.diploma_certificados
  ADD COLUMN IF NOT EXISTS imagen_generada_url TEXT,
  ADD COLUMN IF NOT EXISTS pdf_generado_url TEXT;

CREATE OR REPLACE FUNCTION public.get_diploma_by_token(p_token TEXT)
RETURNS TABLE (
  certificado_id UUID,
  alumno_nombre TEXT,
  curso_nombre TEXT,
  fecha_emision DATE,
  plantilla_imagen_url TEXT,
  imagen_generada_url TEXT,
  pdf_generado_url TEXT,
  revocado BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.id,
    c.alumno_nombre,
    c.curso_nombre,
    c.fecha_emision,
    p.imagen_url,
    c.imagen_generada_url,
    c.pdf_generado_url,
    c.revocado
  FROM public.diploma_certificados c
  INNER JOIN public.diploma_plantillas p ON p.id = c.plantilla_id
  WHERE c.token = p_token
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_diploma_by_token(TEXT) TO anon, authenticated;