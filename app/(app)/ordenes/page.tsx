"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus, Search, ClipboardList, CheckCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCatalogos } from "@/lib/catalogos";
import { ESTADO_ORDEN, fechaCorta, hoyISO, numOrden, type EstadoOrden } from "@/lib/tipos";
import { Badge, BotonCabecera, Cabecera, Cargando, Chips, Vacio } from "@/components/ui";
import { usePerfil } from "@/components/Shell";

type F = "proximas" | "realizada" | "cancelada" | "todas";

export default function OrdenesPage() {
  const { mapaEquipos, mapaPersonal, mapaTipos } = useCatalogos();
  const { puedeEditar } = usePerfil();
  const [f, setF] = useState<F>("proximas");
  const [q, setQ] = useState("");
  const [lista, setLista] = useState<any[] | null>(null);

  useEffect(() => {
    setLista(null);
    let c = createClient().from("ordenes").select("*, orden_equipos(equipo_id, personal_id)").limit(300);
    if (f === "proximas") c = c.in("estado", ["programada", "en_curso"]).order("fecha").order("orden_dia");
    else {
      c = c.order("fecha", { ascending: false }).order("numero", { ascending: false });
      if (f !== "todas") c = c.eq("estado", f);
    }
    c.then(({ data }) => setLista(data ?? []));
  }, [f]);

  const t = q.trim().toLowerCase();
  const filtradas = (lista ?? []).filter((o) => {
    if (!t) return true;
    const txt = [
      numOrden(o), o.barrio, o.direccion, o.trabajos, o.referente, mapaTipos.get(o.tipo_servicio_id)?.nombre,
      ...o.orden_equipos.map((l: any) => `${mapaEquipos.get(l.equipo_id)?.identificador ?? ""} ${mapaPersonal.get(l.personal_id)?.nombre ?? ""}`),
    ].join(" ").toLowerCase();
    return txt.includes(t);
  });
  const hoy = hoyISO();

  return (
    <>
      <Cabecera titulo="Órdenes de trabajo" accion={puedeEditar && <BotonCabecera href="/ordenes/nueva" label="Nueva orden"><Plus /></BotonCabecera>}>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-tinta-tenue" size={20} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nº, barrio, chapa o chofer" className="campo pl-12" />
        </div>
      </Cabecera>
      <div className="mb-4">
        <Chips<F> valor={f} onChange={setF} opciones={[["proximas", "Pendientes"], ["realizada", "Realizadas"], ["cancelada", "Canceladas"], ["todas", "Todas"]]} />
      </div>
      {lista === null ? (
        <Cargando />
      ) : filtradas.length === 0 ? (
        <Vacio icono={<ClipboardList />} titulo="No hay órdenes" texto="Creá una orden desde un pedido o con el botón +." />
      ) : (
        <div className="card divide-y divide-linea overflow-hidden">
          {filtradas.map((o) => {
            const est = ESTADO_ORDEN[o.estado as EstadoOrden];
            const atrasada = o.estado === "programada" && o.fecha < hoy;
            return (
              <Link key={o.id} href={`/ordenes/${o.id}`} className="block p-4 active:bg-marca-50 lg:hover:bg-crema">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold">
                      <span className="text-marca">Nº {numOrden(o)}</span> · {mapaTipos.get(o.tipo_servicio_id)?.nombre ?? "Trabajo"}
                    </div>
                    <div className="truncate text-sm text-tinta-suave">{[fechaCorta(o.fecha), o.barrio].filter(Boolean).join(" · ")}</div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge cls={atrasada ? "bg-red-50 text-red-700" : est.cls}>{atrasada ? "Atrasada" : est.label}</Badge>
                    {o.enviado_chofer_en && <span className="flex items-center gap-1 text-xs font-bold text-wa"><CheckCheck size={14} /> Enviada</span>}
                  </div>
                </div>
                <div className="mt-1 truncate text-xs font-semibold text-tinta-tenue">
                  {o.orden_equipos.map((l: any) => [mapaEquipos.get(l.equipo_id)?.tipo, mapaPersonal.get(l.personal_id)?.nombre].filter(Boolean).join(" – ")).join(" · ")}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
