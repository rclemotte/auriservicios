"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";

// Encabezado de cada pantalla.
export function Cabecera({
  titulo,
  subtitulo,
  volver,
  accion,
  children,
}: {
  titulo: string;
  subtitulo?: string;
  volver?: string | boolean;
  accion?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <header className="no-print relative -mx-4 -mt-4 mb-5 overflow-hidden rounded-b-[2rem] bg-oscuro px-5 pb-6 pt-[calc(env(safe-area-inset-top)+1.25rem)] text-white lg:mx-0 lg:mt-0 lg:rounded-4xl lg:px-8 lg:pt-7">
      <Franjas />
      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {volver &&
              (typeof volver === "string" ? (
                <Link href={volver} className="mb-1 -ml-1 inline-flex items-center text-sm font-bold text-white/85">
                  <ChevronLeft size={18} /> Volver
                </Link>
              ) : (
                <button onClick={() => router.back()} className="mb-1 -ml-1 inline-flex items-center text-sm font-bold text-white/85">
                  <ChevronLeft size={18} /> Volver
                </button>
              ))}
            <h1 className="font-display text-[1.9rem] font-extrabold leading-[1.05] drop-shadow-sm">{titulo}</h1>
            {subtitulo && <p className="mt-1 text-[15px] font-semibold text-white/90">{subtitulo}</p>}
          </div>
          {accion && <div className="flex shrink-0 gap-2 pt-1">{accion}</div>}
        </div>
        {children && <div className="mt-4">{children}</div>}
      </div>
    </header>
  );
}

// Decoración: franjas de obra en diagonal.
export function Franjas({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 400 200" preserveAspectRatio="xMaxYMid slice" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}>
      <g opacity="0.16">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={`M${250 + i * 40} 0 l40 0 l-120 200 l-40 0z`} fill={i % 2 ? "#FFFFFF" : "#F2A900"} />
        ))}
      </g>
      <circle cx="380" cy="190" r="60" fill="#FFFFFF" opacity="0.06" />
    </svg>
  );
}

export function BotonCabecera({ href, children, label }: { href: string; children: React.ReactNode; label: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-marca shadow-flotante transition active:scale-95"
    >
      {children}
    </Link>
  );
}

export function Badge({ cls, children }: { cls: string; children: React.ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-extrabold ${cls}`}>{children}</span>;
}

export function Vacio({ icono, titulo, texto, children }: { icono: React.ReactNode; titulo: string; texto?: string; children?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-3xl bg-marca-50 text-marca">{icono}</div>
      <p className="font-display text-lg font-bold">{titulo}</p>
      {texto && <p className="mt-1 max-w-xs text-sm text-tinta-suave">{texto}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function Cargando({ filas = 5 }: { filas?: number }) {
  return (
    <div className="card divide-y divide-linea overflow-hidden" aria-busy>
      {Array.from({ length: filas }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-4">
          <div className="h-11 w-11 animate-pulse rounded-2xl bg-marca-50" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-2/3 animate-pulse rounded-full bg-marca-50" />
            <div className="h-3 w-1/3 animate-pulse rounded-full bg-marca-50" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Kpi({ valor, label, color = "text-tinta", href }: { valor: number | string; label: string; color?: string; href?: string }) {
  const cuerpo = (
    <>
      <div className={`font-display text-[2rem] font-extrabold leading-none ${color}`}>{valor}</div>
      <div className="mt-1.5 text-[13px] font-bold text-tinta-suave">{label}</div>
    </>
  );
  return href ? (
    <Link href={href} className="card block p-4 transition active:scale-[0.98]">{cuerpo}</Link>
  ) : (
    <div className="card p-4">{cuerpo}</div>
  );
}

export function Seccion({ titulo, accion, children }: { titulo: string; accion?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mb-5">
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="subtitulo">{titulo}</h2>
        {accion}
      </div>
      {children}
    </section>
  );
}

export function Dato({ label, children }: { label: string; children: React.ReactNode }) {
  if (children == null || children === "") return null;
  return (
    <div>
      <div className="text-xs font-bold uppercase tracking-wide text-tinta-tenue">{label}</div>
      <div className="mt-0.5 whitespace-pre-line text-[15px] font-semibold">{children}</div>
    </div>
  );
}

export function Campo({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="etiqueta">{label}</label>
      {children}
    </div>
  );
}

export function Aviso({ tipo = "error", children }: { tipo?: "error" | "ok"; children: React.ReactNode }) {
  return (
    <p className={`rounded-2xl px-4 py-3 text-sm font-bold ${tipo === "error" ? "bg-red-50 text-red-700" : "bg-marca-50 text-marca"}`}>{children}</p>
  );
}

export function Chips<T extends string>({ opciones, valor, onChange }: { opciones: [T, string][]; valor: T; onChange: (v: T) => void }) {
  return (
    <div className="sin-scroll -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
      {opciones.map(([v, l]) => (
        <button key={v} onClick={() => onChange(v)} className={`chip ${valor === v ? "chip-on" : ""}`}>
          {l}
        </button>
      ))}
    </div>
  );
}
