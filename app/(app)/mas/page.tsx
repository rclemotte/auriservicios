"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, LogOut } from "lucide-react";
import { Cabecera } from "@/components/ui";
import { EXTRA, salir, usePerfil } from "@/components/Shell";

export default function MasPage() {
  const router = useRouter();
  const perfil = usePerfil();
  return (
    <>
      <Cabecera titulo="Más" subtitulo={perfil.nombre} />
      <div className="card divide-y divide-linea overflow-hidden">
        {EXTRA.map(({ href, label, Icon, desc }) => (
          <Link key={href} href={href} className="flex items-center gap-3 p-4 active:bg-marca-50">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-marca-50 text-marca">
              <Icon size={22} />
            </div>
            <div className="flex-1">
              <div className="font-bold">{label}</div>
              <div className="text-sm text-tinta-suave">{desc}</div>
            </div>
            <ChevronRight className="text-tinta-tenue" />
          </Link>
        ))}
      </div>
      <button onClick={() => salir(router)} className="btn-borde mt-5 w-full">
        <LogOut size={18} /> Cerrar sesión
      </button>
    </>
  );
}
