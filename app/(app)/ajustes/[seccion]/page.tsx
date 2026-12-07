"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { SECCIONES_AJUSTES } from "@/lib/ajustes";
import { Cabecera } from "@/components/ui";
import { Lista, Usuarios } from "@/components/AjustesPartes";

function Contenido({ slug }: { slug: string }) {
  switch (slug) {
    case "usuarios":
      return <Usuarios />;
    case "comunicacion":
      return (
        <Lista
          tabla="contactos_aviso"
          orden="nombre"
          nuevo={{ area: "Comunicación" }}
          textoNuevo="Agregar contacto"
          vacio="Cargá a las personas o grupos de Comunicación que reciben el aviso de cada trabajo."
          campos={[{ k: "nombre", label: "Nombre" }, { k: "area", label: "Área" }, { k: "whatsapp", label: "WhatsApp", tipo: "tel" }]}
        />
      );
    case "control":
      return (
        <Lista
          tabla="items_control"
          orden="posicion"
          nuevo={{ aplica_a: "todos" }}
          textoNuevo="Agregar ítem"
          campos={[
            { k: "nombre", label: "Ítem a revisar" },
            { k: "aplica_a", label: "Aplica a", tipo: "select", opciones: [["todos", "Todos"], ["vehiculo", "Vehículos"], ["maquina", "Máquinas"]] },
          ]}
        />
      );
    case "servicios":
      return (
        <Lista
          tabla="tipos_servicio"
          orden="id"
          nuevo={{}}
          textoNuevo="Agregar servicio"
          campos={[{ k: "nombre", label: "Servicio" }, { k: "equipo_sugerido", label: "Equipo sugerido" }]}
        />
      );
  }
  return null;
}

export default function SeccionAjustesPage() {
  const { seccion } = useParams<{ seccion: string }>();
  const s = SECCIONES_AJUSTES.find((x) => x.slug === seccion);
  if (!s) notFound();

  return (
    <>
      <Cabecera titulo={s.titulo} subtitulo={s.desc} volver="/ajustes">
        <div className="sin-scroll -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0">
          {SECCIONES_AJUSTES.map((x) => (
            <Link
              key={x.slug}
              href={`/ajustes/${x.slug}`}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-bold transition ${
                x.slug === s.slug ? "bg-white text-tinta" : "bg-white/10 text-white/85 hover:bg-white/20"
              }`}
            >
              {x.titulo}
            </Link>
          ))}
        </div>
      </Cabecera>
      <div className="mx-auto max-w-3xl">
        <Contenido slug={s.slug} />
      </div>
    </>
  );
}
