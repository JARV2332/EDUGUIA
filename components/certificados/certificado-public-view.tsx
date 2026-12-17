import Link from "next/link";
import { CertificadoPrintButton } from "@/components/certificados/certificado-print-button";
import { LandingFooter, LandingHeader, LandingLayout } from "@/components/landing/landing-shell";
import type { PublicCertificado } from "@/app/api/public/certificado/[token]/route";

function formatFecha(iso?: string): string {
  if (!iso) return "";
  try {
    return new Date(iso + "T12:00:00").toLocaleDateString("es-GT", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export function CertificadoPublicView({
  token,
  data,
}: {
  token: string;
  data: PublicCertificado;
}) {
  const qrSrc = `/api/public/certificado/${token}/qr`;
  const imagenFinal = data.imagen_generada_url || null;
  const tieneArchivo = Boolean(imagenFinal || data.pdf_generado_url);

  if (!data.valido) {
    return (
      <LandingLayout pageClass="landing-page--certificado">
        <LandingHeader />
        <main className="site-main">
          <div className="landing-content certificado-page">
            <div className="certificado-invalid">
              <h1>Certificado no válido</h1>
              <p>
                {data.revocado
                  ? "Este diploma fue revocado y ya no puede usarse como comprobante."
                  : "No encontramos un diploma con este código de verificación. Revisa el enlace o QR."}
              </p>
              <Link href="/servicios/" className="btn-primary">
                Ver cursos EduKids
              </Link>
            </div>
          </div>
        </main>
        <LandingFooter />
      </LandingLayout>
    );
  }

  return (
    <LandingLayout pageClass="landing-page--certificado">
      <LandingHeader />
      <main className="site-main">
        <div className="landing-content certificado-page">
          <div className="certificado-valid-badge" role="status">
            <span className="certificado-valid-badge__icon" aria-hidden="true">
              ✓
            </span>
            <div>
              <strong>Certificado verificado</strong>
              <p>EDUKIDS certifica y valida que el siguiente alumno completó el curso indicado.</p>
            </div>
          </div>

          {!tieneArchivo && (
            <p className="certificado-alert">
              El archivo del diploma se está actualizando. Mientras tanto puedes verificar los datos abajo y escanear el
              QR.
            </p>
          )}

          <div className="certificado-card">
            <div
              className={
                imagenFinal ? "certificado-card__frame certificado-card__frame--final" : "certificado-card__frame"
              }
            >
              {imagenFinal ? (
                <img
                  src={imagenFinal}
                  alt={`Diploma de ${data.alumno_nombre}`}
                  className="certificado-card__bg certificado-card__bg--final"
                  loading="eager"
                />
              ) : (
                data.plantilla_imagen_url && (
                  <img
                    src={data.plantilla_imagen_url}
                    alt=""
                    className="certificado-card__bg certificado-card__bg--plantilla-sola"
                    loading="eager"
                  />
                )
              )}
            </div>

            <div className="certificado-qr-panel" aria-label="Código QR de validación">
              <img src={qrSrc} width={96} height={96} alt="" className="certificado-qr-panel__img" />
              <div>
                <strong>Validar en edukidsgt.com</strong>
                <p className="certificado-qr-panel__hint">Escanea para confirmar este diploma.</p>
              </div>
            </div>
          </div>

          <div className="certificado-downloads">
            {data.pdf_generado_url && (
              <a className="btn-primary certificado-downloads__btn" href={data.pdf_generado_url} target="_blank" rel="noopener noreferrer">
                Descargar PDF
              </a>
            )}
            {imagenFinal && (
              <a
                className="btn-primary course-card__cta--secondary certificado-downloads__btn"
                href={imagenFinal}
                target="_blank"
                rel="noopener noreferrer"
              >
                Descargar PNG
              </a>
            )}
          </div>

          {tieneArchivo && <CertificadoPrintButton />}

          <div className="certificado-copy">
            <h1>Diploma digital EduKids</h1>
            <p>
              <strong>{data.alumno_nombre}</strong> completó el curso <strong>{data.curso_nombre}</strong>
              {data.fecha_emision ? <> el {formatFecha(data.fecha_emision)}</> : null}.
            </p>
            <p className="certificado-copy__legal">
              Institute of Technology &amp; Education (I.T.E.) · Programa EduKids · Guatemala
            </p>
          </div>
        </div>
      </main>
      <LandingFooter />
    </LandingLayout>
  );
}