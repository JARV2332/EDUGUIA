import type { Metadata } from "next";
import { headers } from "next/headers";
import { CertificadoPublicView } from "@/components/certificados/certificado-public-view";
import type { PublicCertificado } from "@/app/api/public/certificado/[token]/route";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ token: string }> };

async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host) {
    const proto = h.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "http://localhost:3000";
}

async function loadCertificado(token: string): Promise<PublicCertificado> {
  const base = await requestOrigin();
  const res = await fetch(`${base}/api/public/certificado/${token}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    if (res.status === 404) return { valido: false };
    return { valido: false };
  }
  return (await res.json()) as PublicCertificado;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params;
  const data = await loadCertificado(token);
  if (!data.valido || !data.alumno_nombre) {
    return { title: "Validación de diploma | EduKids" };
  }
  return {
    title: `Diploma verificado — ${data.alumno_nombre} | EduKids`,
    description: `EDUKIDS certifica la finalización del curso ${data.curso_nombre ?? ""}.`,
    robots: { index: false, follow: false },
  };
}

export default async function CertificadoPage({ params }: PageProps) {
  const { token } = await params;
  const data = await loadCertificado(token);
  return <CertificadoPublicView token={token} data={data} />;
}