"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, Search, Users, MessageCircle } from "lucide-react";
import { useCatalogos } from "@/lib/catalogos";
import { FUNCIONES } from "@/lib/tipos";
import { BotonCabecera, Cabecera, Cargando, Chips, Vacio } from "@/components/ui";
import { usePerfil } from "@/components/Shell";

export default function PersonalPage() {
  const { personal, mapaEquipos, listo } = useCatalogos();
  const { puedeEditar } = usePerfil();
  const [f, setF] = useState("todos");
  const [q, setQ] = useState("");

  const lista = personal.filter((p) => {
    if (f === "inactivos" ? p.activo : !p.activo) return false;
    if (f !== "todos" && f !== "inactivos" && p.funcion !== f) return false;
    const t = q.trim().toLowerCase();
    return !t || [p.nombre, p.ci, p.whatsapp].join(" ").toLowerCase().includes(t);
  });

  return (
    <>
      <Cabecera
        titulo="Personal"
        subtitulo="Choferes, operadores y cuadrilla"
        accion={puedeEditar && <BotonCabecera href="/personal/nuevo" label="Nueva persona"><Plus /></BotonCabecera>}
      >
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-tinta-tenue" size={20} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, CI o teléfono" className="campo pl-12" />
        </div>
      </Cabecera>
      <div className="mb-4">
        <Chips
          valor={f}
          onChange={setF}
          opciones={[["todos", "Todos"], ["chofer", "Choferes"], ["operador", "Operadores"], ["cuadrilla", "Cuadrilla"], ["referente", "Referentes"], ["inactivos", "Inactivos"]]}
        />
      </div>
      {!listo ? (
        <Cargando />
      ) : lista.length === 0 ? (
        <Vacio icono={<Users />} titulo="No hay personas" texto="Cargá choferes y operadores con su WhatsApp para enviarles las órdenes." />
      ) : (
        <div className="card divide-y divide-linea overflow-hidden">
          {lista.map((p) => {
            const e = p.equipo_habitual_id ? mapaEquipos.get(p.equipo_habitual_id) : null;
            return (
              <Link key={p.id} href={`/personal/${p.id}`} className="flex items-center gap-3 p-4 active:bg-marca-50 lg:hover:bg-crema">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-marca text-lg font-bold text-white font-display">
                  {p.nombre.split(" ").map((x) => x[0]).slice(0, 2).join("")}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold">{p.nombre}</div>
                  <div className="truncate text-sm text-tinta-suave">
                    {[FUNCIONES[p.funcion], e ? `${e.tipo} ${e.identificador}` : null].filter(Boolean).join(" · ")}
                  </div>
                </div>
                {p.whatsapp ? <MessageCircle className="text-wa" size={20} /> : <span className="text-xs font-bold text-obra-dark">Sin WhatsApp</span>}
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
