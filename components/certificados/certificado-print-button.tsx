"use client";

export function CertificadoPrintButton() {
  return (
    <div className="certificado-print">
      <button type="button" className="btn-primary" onClick={() => window.print()}>
        Imprimir o guardar PDF
      </button>
    </div>
  );
}