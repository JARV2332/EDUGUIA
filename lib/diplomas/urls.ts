export function getSiteOrigin(): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (base && !base.includes("localhost")) return base;
  return "https://edukidsgt.com";
}

export function certificadoPublicPath(token: string): string {
  return `/certificado/${token}`;
}

export function certificadoPublicUrl(token: string): string {
  return `${getSiteOrigin()}${certificadoPublicPath(token)}`;
}

export function newCertificadoToken(): string {
  return crypto.randomUUID().replace(/-/g, "");
}