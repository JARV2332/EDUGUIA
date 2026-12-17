-- Incluir archivos generados en validación pública

DROP FUNCTION IF EXISTS public.get_diploma_by_token(TEXT);

CREATE FUNCTION public.get_diploma_by_token(p_token TEXT)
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