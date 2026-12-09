"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus, ListChecks } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCatalogos } from "@/lib/catalogos";
import { fechaCorta, hoyISO, sumarDias } from "@/lib/tipos";
import { Badge, BotonCabecera, Cabecera, Cargando, Seccion, Vacio } from "@/components/ui";
import { usePerfil } from "@/components/Shell";

export default function ControlesPage() {
  const { puedeEditar } = usePerfil();
  const { equipos, mapaEquipos, listo } = useCatalogos();
  const [lista, setLista] = useState<any[] | null>(null);

  useEffect(() => {
    createClient()
      .from("controles")
      .select("id, equipo_id, fecha, responsable, control_respuestas(resultado)")
      .order("fecha", { ascending: false })
      .limit(300)
      .then(({ data }) => setLista(data ?? []));
  }, []);

  // Equipos sin control en los últimos 7 días
  const haceSemana = sumarDias(hoyISO(), -7);
  const conControl = new Set((lista ?? []).filter((c) => c.fecha > haceSemana).map((c) => c.equipo_id));
  const faltan = equipos.filter((e) => e.estado !== "baja" && !conControl.has(e.id));

  return (
    <>
      <Cabecera titulo="Control semanal" subtitulo="Revisión de ítems por vehículo y máquina" accion={puedeEditar && <BotonCabecera href="/controles/nuevo" label="Nuevo control"><Plus /></BotonCabecera>} />
      {!lista || !listo ? (
        <Cargando />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Seccion titulo={`Sin control esta semana (${faltan.length})`}>
            {faltan.length === 0 ? (
              <p className="card p-4 text-sm font-bold text-marca">Todos los equipos tienen su control de la semana.</p>
            ) : (
              <div className="card flex flex-wrap gap-2 p-4">
                {faltan.map((e) => (
                  <Link key={e.id} href={`/controles/nuevo?equipo=${e.id}`} className="rounded-full bg-obra-50 px-3 py-1.5 text-sm font-bold text-obra-dark">
                    {e.tipo} {e.identificador}
                  </Link>
                ))}
              </div>
            )}
          </Seccion>
          <Seccion titulo="Últimos controles">
            {lista.length === 0 ? (
              <Vacio icono={<ListChecks />} titulo="Todavía no hay controles" texto="Los ítems a revisar se configuran en Ajustes." />
            ) : (
              <div className="card divide-y divide-linea overflow-hidden">
                {lista.map((c) => {
                  const e = mapaEquipos.get(c.equipo_id);
                  const malos = c.control_respuestas.filter((r: any) => r.resultado === "mal").length;
                  const obs = c.control_respuestas.filter((r: any) => r.resultado === "observado").length;
                  return (
                    <Link key={c.id} href={`/controles/${c.id}`} className="flex items-center justify-between gap-2 p-4 active:bg-marca-50">
                      <div>
                        <div className="font-bold">{e ? `${e.tipo} ${e.identificador}` : "Equipo"}</div>
                        <div className="text-sm text-tinta-suave">{[fechaCorta(c.fecha), c.responsable].filter(Boolean).join(" · ")}</div>
                      </div>
                      <Badge cls={malos ? "bg-red-50 text-red-700" : obs ? "bg-obra-50 text-obra-dark" : "bg-marca-50 text-marca"}>
                        {malos ? `${malos} mal` : obs ? `${obs} observados` : "Todo OK"}
                      </Badge>
                    </Link>
                  );
                })}
              </div>
            )}
          </Seccion>
        </div>
      )}
    </>
  );
}
