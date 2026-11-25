"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import OrdenForm from "@/components/OrdenForm";
import { Cabecera, Cargando } from "@/components/ui";

function Contenido() {
  const sp = useSearchParams();
  const sol = sp.get("solicitud");
  return <OrdenForm solicitudInicial={sol ? Number(sol) : undefined} fechaInicial={sp.get("fecha") ?? undefined} />;
}

export default function NuevaOrdenPage() {
  return (
    <>
      <Cabecera titulo="Nueva orden de trabajo" subtitulo="Asigná equipos y choferes" volver />
      <Suspense fallback={<Cargando />}>
        <Contenido />
      </Suspense>
    </>
  );
}
