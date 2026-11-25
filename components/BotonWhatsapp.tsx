"use client";

import { MessageCircle, CheckCheck } from "lucide-react";
import { enlaceWhatsapp, fechaHora } from "@/lib/tipos";

// Abre WhatsApp con el mensaje armado. Sin número, deja elegir chat o grupo.
export default function BotonWhatsapp({
  tel,
  texto,
  children,
  enviado,
  onEnviado,
  variante = "lleno",
}: {
  tel?: string | null;
  texto: string;
  children: React.ReactNode;
  enviado?: string | null;
  onEnviado?: () => void;
  variante?: "lleno" | "borde";
}) {
  return (
    <div>
      <a
        href={enlaceWhatsapp(tel, texto)}
        target="_blank"
        rel="noreferrer"
        onClick={() => onEnviado?.()}
        className={variante === "lleno" ? "btn w-full bg-wa text-white" : "btn w-full border-2 border-wa bg-white text-tinta"}
      >
        <MessageCircle size={20} /> {children}
      </a>
      {enviado && (
        <p className="mt-1 flex items-center justify-center gap-1 text-xs font-bold text-tinta-suave">
          <CheckCheck size={14} className="text-wa" /> Enviado {fechaHora(enviado)}
        </p>
      )}
    </div>
  );
}
