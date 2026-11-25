"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus, Search, Inbox, MapPin, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCatalogos } from "@/lib/catalogos";
import { ESTADO_SOLICITUD, PRIORIDADES, SOLICITANTES, fechaHora, type EstadoSolicitud, type Solicitud } from "@/lib/tipos";
import { Badge, BotonCabecera, Cabecera, Cargando, Chips, Vacio } from "@/components/ui";
import { usePerfil } from "@/components/Shell";

type F = "pendiente" | "programada" | "realizada" | "todas";

export default function SolicitudesPage() {
  const { mapaTipos } = useCatalogos();
  const { puedeEditar } = usePerfil();
  const [filtro, setFiltro] = useState<F>("pendiente");
  const [q, setQ] = useState("");
  const [lista, setLista] = useState<Solicitud[] | null>(null);

  useEffect(() => {
    setLista(null);
    let c = createClient().from("solicitudes").select("*").order("fecha_hora", { ascending: false }).limit(300);
    if (filtro !== "todas") c = c.eq("estado", filtro);
    c.then(({ data }) => setLista((data as Solicitud[]) ?? []));
  }, [filtro]);

  const t = q.trim().toLowerCase();
  const filtradas = (lista ?? []).filter(
    (s) => !t || [s.barrio, s.direccion, s.solicitante_nombre, s.contacto_nombre, s.contacto_telefono, s.descripcion, mapaTipos.get(s.tipo_servicio_id ?? -1)?.nombre].join(" ").toLowerCase().includes(t)
  );

  return (
    <>
      <Cabecera titulo="Pedidos" subtitulo="Solicitudes de ciudadanos, comisiones y autoridades" accion={puedeEditar && <BotonCabecera href="/solicitudes/nueva" label="Nuevo pedido"><Plus /></BotonCabecera>}>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-tinta-tenue" size={20} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por barrio, nombre, teléfono…" className="campo pl-12" />
        </div>
      </Cabecera>
      <div className="mb-4">
        <Chips<F> valor={filtro} onChange={setFiltro} opciones={[["pendiente", "Pendientes"], ["programada", "Programadas"], ["realizada", "Realizadas"], ["todas", "Todas"]]} />
      </div>
      {lista === null ? (
        <Cargando />
      ) : filtradas.length === 0 ? (
        <Vacio icono={<Inbox />} titulo="No hay pedidos" texto="Cargá cada pedido que llega por teléfono, WhatsApp o en persona." />
      ) : (
        <div className="card divide-y divide-linea overflow-hidden">
          {filtradas.map((s) => {
            const est = ESTADO_SOLICITUD[s.estado as EstadoSolicitud];
            return (
              <Link key={s.id} href={`/solicitudes/${s.id}`} className="block p-4 active:bg-marca-50 lg:hover:bg-crema">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold">{mapaTipos.get(s.tipo_servicio_id ?? -1)?.nombre ?? "Pedido"}</div>
                    <div className="flex items-center gap-1 text-sm text-tinta-suave">
                      <MapPin size={14} className="shrink-0" />
                      <span className="truncate">{[s.barrio, s.direccion].filter(Boolean).join(" – ") || "Sin ubicación"}</span>
                      {s.ubicacion_confirmada && <Check size={14} className="shrink-0 text-marca" />}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge cls={est.cls}>{est.label}</Badge>
                    {s.prioridad !== "normal" && <Badge cls={PRIORIDADES[s.prioridad].cls}>{PRIORIDADES[s.prioridad].label}</Badge>}
                  </div>
                </div>
                <div className="mt-1 text-xs font-semibold text-tinta-tenue">
                  #{s.id} · {fechaHora(s.fecha_hora)} · {SOLICITANTES[s.solicitante_tipo]}
                  {s.solicitante_nombre ? `: ${s.solicitante_nombre}` : ""}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
