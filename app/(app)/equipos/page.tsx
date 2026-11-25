"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Truck, Tractor } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCatalogos } from "@/lib/catalogos";
import { ESTADO_EQUIPO, hoyISO, type EstadoEquipo } from "@/lib/tipos";
import { Badge, BotonCabecera, Cabecera, Cargando, Chips, Kpi, Vacio } from "@/components/ui";
import { usePerfil } from "@/components/Shell";

type Filtro = "todos" | "maquina" | "vehiculo" | "libres" | "no_operativos";

export default function EquiposPage() {
  const { equipos, personal, listo } = useCatalogos();
  const { puedeEditar } = usePerfil();
  const [ocupados, setOcupados] = useState<Set<number>>(new Set());
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [q, setQ] = useState("");

  useEffect(() => {
    // Equipos ya asignados a una orden de hoy
    createClient()
      .from("orden_equipos")
      .select("equipo_id, ordenes!inner(fecha, estado)")
      .eq("ordenes.fecha", hoyISO())
      .neq("ordenes.estado", "cancelada")
      .then(({ data }) => setOcupados(new Set((data ?? []).map((r: any) => r.equipo_id))));
  }, []);

  const operador = useMemo(() => {
    const m = new Map<number, string[]>();
    personal.filter((p) => p.activo && p.equipo_habitual_id).forEach((p) => {
      m.set(p.equipo_habitual_id!, [...(m.get(p.equipo_habitual_id!) ?? []), p.nombre]);
    });
    return m;
  }, [personal]);

  const lista = equipos.filter((e) => {
    if (filtro === "maquina" && e.clase !== "maquina") return false;
    if (filtro === "vehiculo" && e.clase !== "vehiculo") return false;
    if (filtro === "libres" && (e.estado !== "operativo" || ocupados.has(e.id))) return false;
    if (filtro === "no_operativos" && e.estado === "operativo") return false;
    const t = q.trim().toLowerCase();
    return !t || [e.tipo, e.identificador, e.marca_modelo, ...(operador.get(e.id) ?? [])].join(" ").toLowerCase().includes(t);
  });

  const operativos = equipos.filter((e) => e.estado === "operativo").length;
  const libres = equipos.filter((e) => e.estado === "operativo" && !ocupados.has(e.id)).length;

  return (
    <>
      <Cabecera
        titulo="Equipos"
        subtitulo="Maquinarias y vehículos"
        accion={puedeEditar && <BotonCabecera href="/equipos/nuevo" label="Nuevo equipo"><Plus /></BotonCabecera>}
      >
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-tinta-tenue" size={20} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por tipo, chapa, número u operador" className="campo pl-12" />
        </div>
      </Cabecera>

      <div className="mb-4 grid grid-cols-3 gap-3">
        <Kpi valor={operativos} label="Operativos" color="text-marca" />
        <Kpi valor={libres} label="Libres hoy" />
        <Kpi valor={equipos.length - operativos} label="Taller / desuso" color="text-obra-dark" />
      </div>

      <div className="mb-4">
        <Chips<Filtro>
          valor={filtro}
          onChange={setFiltro}
          opciones={[["todos", "Todos"], ["maquina", "Maquinarias"], ["vehiculo", "Vehículos"], ["libres", "Libres hoy"], ["no_operativos", "Taller / desuso"]]}
        />
      </div>

      {!listo ? (
        <Cargando />
      ) : lista.length === 0 ? (
        <Vacio icono={<Truck />} titulo="No hay equipos" texto="Cargá las maquinarias y vehículos con su número o chapa." />
      ) : (
        <div className="card divide-y divide-linea overflow-hidden">
          {lista.map((e) => {
            const Icon = e.clase === "maquina" ? Tractor : Truck;
            const est = ESTADO_EQUIPO[e.estado as EstadoEquipo];
            return (
              <Link key={e.id} href={`/equipos/${e.id}`} className="flex items-center gap-3 p-4 active:bg-marca-50 lg:hover:bg-crema">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-marca-50 text-marca"><Icon size={22} /></div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold">
                    {e.tipo} <span className="font-display text-marca">{e.identificador}</span>
                  </div>
                  <div className="truncate text-sm text-tinta-suave">
                    {[e.marca_modelo, operador.get(e.id)?.join(", ") ?? "Sin operador asignado"].filter(Boolean).join(" · ")}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge cls={est.cls}>{est.label}</Badge>
                  {e.estado === "operativo" && ocupados.has(e.id) && <Badge cls="bg-blue-50 text-blue-700">Asignado hoy</Badge>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
