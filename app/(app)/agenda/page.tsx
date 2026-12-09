"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, CalendarDays, Check, CheckCheck, Inbox } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCatalogos } from "@/lib/catalogos";
import { mensajeAgenda, mensajeRutina } from "@/lib/mensajes";
import { fechaLarga, hoyISO, hora, numOrden, sumarDias, type LineaOrden, type Orden } from "@/lib/tipos";
import { Cabecera, Cargando, Kpi, Seccion, Vacio } from "@/components/ui";
import BotonWhatsapp from "@/components/BotonWhatsapp";
import { usePerfil } from "@/components/Shell";

type OrdenDia = Orden & { orden_equipos: LineaOrden[] };

export default function AgendaPage() {
  const { puedeEditar } = usePerfil();
  const { equipos, mapaEquipos, mapaPersonal, mapaTipos, listo } = useCatalogos();
  const [fecha, setFecha] = useState(hoyISO());
  const [ordenes, setOrdenes] = useState<OrdenDia[] | null>(null);
  const [pendientes, setPendientes] = useState(0);

  async function cargar() {
    const sb = createClient();
    const { data } = await sb
      .from("ordenes")
      .select("*, orden_equipos(*)")
      .lte("fecha", fecha)
      .or(`fecha.eq.${fecha},fecha_hasta.gte.${fecha}`)
      .neq("estado", "cancelada")
      .order("orden_dia", { nullsFirst: false })
      .order("numero");
    setOrdenes(((data as OrdenDia[]) ?? []).map((o) => ({ ...o, orden_equipos: [...o.orden_equipos].sort((a, b) => a.posicion - b.posicion) })));
    const { count } = await sb.from("solicitudes").select("id", { count: "exact", head: true }).eq("estado", "pendiente");
    setPendientes(count ?? 0);
  }

  useEffect(() => {
    setOrdenes(null);
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha]);

  const ctx = { equipos: mapaEquipos, personal: mapaPersonal };
  const usados = useMemo(() => new Set((ordenes ?? []).flatMap((o) => o.orden_equipos.map((l) => l.equipo_id))), [ordenes]);
  const libres = equipos.filter((e) => e.estado === "operativo" && !usados.has(e.id));
  const noOperativos = equipos.filter((e) => e.estado === "en_taller" || e.estado === "fuera_de_servicio");

  // Rutina por persona
  const porPersona = useMemo(() => {
    const m = new Map<number, { orden: Orden; linea: LineaOrden; servicio?: string | null }[]>();
    (ordenes ?? []).forEach((o) =>
      o.orden_equipos.forEach((l) => {
        if (!l.personal_id) return;
        m.set(l.personal_id, [...(m.get(l.personal_id) ?? []), { orden: o, linea: l, servicio: mapaTipos.get(o.tipo_servicio_id ?? -1)?.nombre }]);
      })
    );
    return Array.from(m.entries())
      .map(([pid, items]) => ({ persona: mapaPersonal.get(pid)!, items }))
      .filter((x) => x.persona)
      .sort((a, b) => a.persona.nombre.localeCompare(b.persona.nombre));
  }, [ordenes, mapaPersonal, mapaTipos]);

  async function alternarHecho(o: Orden) {
    await createClient().from("ordenes").update({ estado: o.estado === "realizada" ? "programada" : "realizada" }).eq("id", o.id);
    cargar();
  }

  async function marcarRutina(items: { linea: LineaOrden }[]) {
    const sb = createClient();
    const ahora = new Date().toISOString();
    await sb.from("orden_equipos").update({ enviado_en: ahora }).in("id", items.map((i) => i.linea.id!));
    cargar();
  }

  const esHoy = fecha === hoyISO();
  const hechas = (ordenes ?? []).filter((o) => o.estado === "realizada").length;

  return (
    <>
      <Cabecera
        titulo={esHoy ? "Agenda de hoy" : "Agenda"}
        subtitulo={fechaLarga(fecha)}
        accion={puedeEditar && (
          <Link href={`/ordenes/nueva?fecha=${fecha}`} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-marca shadow-flotante" aria-label="Nueva orden"><Plus /></Link>
        )}
      >
        <div className="flex items-center gap-2">
          <button onClick={() => setFecha(sumarDias(fecha, -1))} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15" aria-label="Día anterior"><ChevronLeft /></button>
          <input type="date" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} className="campo flex-1 border-white/20 bg-white/10 text-white [color-scheme:dark]" />
          <button onClick={() => setFecha(sumarDias(fecha, 1))} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15" aria-label="Día siguiente"><ChevronRight /></button>
          {!esHoy && <button onClick={() => setFecha(hoyISO())} className="btn-chico bg-white text-tinta">Hoy</button>}
        </div>
      </Cabecera>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi valor={ordenes ? `${hechas}/${ordenes.length}` : "–"} label="Trabajos hechos" color="text-marca" />
        <Kpi valor={usados.size} label="Equipos asignados" />
        <Kpi valor={libres.length} label="Equipos libres" />
        <Kpi valor={pendientes} label="Pedidos pendientes" color="text-obra-dark" href="/solicitudes" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Seccion titulo="Cuadrillas del día">
          {!ordenes || !listo ? (
            <Cargando filas={3} />
          ) : ordenes.length === 0 ? (
            <Vacio icono={<CalendarDays />} titulo="No hay trabajos para este día" texto="Creá una orden desde un pedido pendiente o con el botón +.">
              <Link href="/solicitudes" className="btn-claro"><Inbox size={18} /> Ver pedidos pendientes</Link>
            </Vacio>
          ) : (
            <div className="space-y-3">
              {ordenes.map((o, i) => {
                const hecho = o.estado === "realizada";
                return (
                  <div key={o.id} className={`card flex gap-3 p-4 ${hecho ? "opacity-70" : ""}`}>
                    <button
                      onClick={() => puedeEditar && alternarHecho(o)}
                      disabled={!puedeEditar}
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 font-display text-lg font-extrabold transition ${
                        hecho ? "border-marca bg-marca text-white" : "border-linea text-tinta"
                      }`}
                      aria-label={hecho ? "Marcar como pendiente" : "Marcar como hecho"}
                      title={hecho ? "Hecho" : "Marcar como hecho"}
                    >
                      {hecho ? <Check /> : o.orden_dia ?? i + 1}
                    </button>
                    <Link href={`/ordenes/${o.id}`} className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className={`font-bold ${hecho ? "line-through" : ""}`}>{mapaTipos.get(o.tipo_servicio_id ?? -1)?.nombre ?? o.trabajos?.split("\n")[0] ?? "Trabajo"}</div>
                        <span className="shrink-0 text-xs font-bold text-tinta-tenue">Nº {numOrden(o)}</span>
                      </div>
                      <div className="text-sm font-semibold text-marca">{[o.barrio, o.direccion].filter(Boolean).join(" – ")}</div>
                      <ul className="mt-2 space-y-0.5 text-sm">
                        {o.orden_equipos.map((l) => (
                          <li key={l.id} className="flex items-center gap-2">
                            <span className="font-bold">{mapaEquipos.get(l.equipo_id ?? -1)?.tipo ?? "—"}</span>
                            <span className="text-tinta-suave">{mapaPersonal.get(l.personal_id ?? -1)?.nombre ?? "sin asignar"}</span>
                            {l.enviado_en && <CheckCheck size={14} className="text-wa" />}
                          </li>
                        ))}
                      </ul>
                      <div className="mt-1 text-xs text-tinta-suave">
                        {[o.hora_desde && `${hora(o.hora_desde)}–${hora(o.hora_hasta)}`, o.referente && `👷 ${o.referente}`, o.materiales && `📦 ${o.materiales}`].filter(Boolean).join(" · ")}
                      </div>
                    </Link>
                  </div>
                );
              })}
              <BotonWhatsapp
                variante="borde"
                texto={mensajeAgenda(fecha, ordenes.map((o) => ({ orden: o, lineas: o.orden_equipos, servicio: mapaTipos.get(o.tipo_servicio_id ?? -1)?.nombre })), ctx)}
              >
                Compartir la agenda del día
              </BotonWhatsapp>
            </div>
          )}
        </Seccion>

        <div>
          <Seccion titulo="Rutina para cada chofer">
            {porPersona.length === 0 ? (
              <p className="card p-4 text-sm text-tinta-suave">Cuando asignes choferes a las órdenes del día, vas a poder mandarles su rutina desde acá.</p>
            ) : (
              <div className="card divide-y divide-linea">
                {porPersona.map(({ persona, items }) => {
                  const enviado = items.every((x) => x.linea.enviado_en);
                  return (
                    <div key={persona.id} className="space-y-2 p-4">
                      <div className="flex items-center justify-between">
                        <Link href={`/personal/${persona.id}`} className="font-bold">{persona.nombre}</Link>
                        <span className="text-xs font-bold text-tinta-suave">{items.length} trabajo{items.length > 1 ? "s" : ""}</span>
                      </div>
                      {persona.whatsapp ? (
                        <BotonWhatsapp
                          tel={persona.whatsapp}
                          variante={enviado ? "borde" : "lleno"}
                          texto={mensajeRutina(persona, fecha, items, ctx)}
                          onEnviado={() => marcarRutina(items)}
                        >
                          {enviado ? "Reenviar rutina" : "Enviar rutina del día"}
                        </BotonWhatsapp>
                      ) : (
                        <p className="text-sm font-bold text-obra-dark">Sin WhatsApp cargado</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Seccion>

          <Seccion titulo="Disponibilidad">
            <div className="card space-y-3 p-4">
              <div>
                <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-tinta-tenue">Libres ({libres.length})</div>
                <div className="flex flex-wrap gap-1.5">
                  {libres.map((e) => (
                    <Link key={e.id} href={`/equipos/${e.id}`} className="rounded-full bg-marca-50 px-2.5 py-1 text-xs font-bold text-marca">{e.tipo} {e.identificador}</Link>
                  ))}
                  {libres.length === 0 && <span className="text-sm text-tinta-suave">Todos los equipos operativos están asignados.</span>}
                </div>
              </div>
              {noOperativos.length > 0 && (
                <div>
                  <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-tinta-tenue">En taller o descompuestos ({noOperativos.length})</div>
                  <div className="flex flex-wrap gap-1.5">
                    {noOperativos.map((e) => (
                      <Link key={e.id} href={`/equipos/${e.id}`} className="rounded-full bg-obra-50 px-2.5 py-1 text-xs font-bold text-obra-dark">{e.tipo} {e.identificador}</Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Seccion>
        </div>
      </div>
    </>
  );
}
