"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCatalogos } from "@/lib/catalogos";
import { ESTADO_EQUIPO, hoyISO, limpiarVacios, type LineaOrden, type Orden, type Solicitud } from "@/lib/tipos";
import { Aviso, Campo, Cargando } from "@/components/ui";

const LINEA_VACIA: LineaOrden = { equipo_id: null, personal_id: null, nro_talonario: null, km_salida: null, km_vuelta: null, combustible_lts: null, combustible_gs: null, posicion: 1 };

export default function OrdenForm({ ordenId, solicitudInicial, fechaInicial }: { ordenId?: number; solicitudInicial?: number; fechaInicial?: string }) {
  const router = useRouter();
  const { equipos, personal, tipos, mapaEquipos, listo } = useCatalogos();
  const [o, setO] = useState<Partial<Orden> | null>(ordenId ? null : { tipo: "ordinario", fecha: fechaInicial ?? hoyISO(), hora_desde: "06:00", hora_hasta: "13:00", area_asignada: "Servicios Generales", estado: "programada" });
  const [lineas, setLineas] = useState<LineaOrden[]>([{ ...LINEA_VACIA }]);
  const [pedidos, setPedidos] = useState<number[]>(solicitudInicial ? [solicitudInicial] : []);
  const [pendientes, setPendientes] = useState<Solicitud[]>([]);
  const [ocupados, setOcupados] = useState<Map<number, number>>(new Map()); // equipo -> nº orden del mismo día
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const sb = createClient();
    (async () => {
      if (ordenId) {
        const [{ data: od }, { data: ls }, { data: ss }] = await Promise.all([
          sb.from("ordenes").select("*").eq("id", ordenId).single(),
          sb.from("orden_equipos").select("*").eq("orden_id", ordenId).order("posicion"),
          sb.from("orden_solicitudes").select("solicitud_id").eq("orden_id", ordenId),
        ]);
        setO(od);
        if (ls?.length) setLineas(ls as LineaOrden[]);
        setPedidos((ss ?? []).map((r: any) => r.solicitud_id));
      }
      const { data: pend } = await sb.from("solicitudes").select("*").in("estado", ["pendiente", "programada"]).order("fecha_hora", { ascending: false }).limit(200);
      setPendientes((pend as Solicitud[]) ?? []);
      // Prellenar desde el pedido
      if (!ordenId && solicitudInicial) {
        const s = (pend ?? []).find((p: any) => p.id === solicitudInicial) ?? (await sb.from("solicitudes").select("*").eq("id", solicitudInicial).single()).data;
        if (s) {
          if (!(pend ?? []).some((p: any) => p.id === s.id)) setPendientes((x) => [s, ...x]);
          setO((prev) => ({
            ...prev,
            tipo_servicio_id: s.tipo_servicio_id,
            barrio: s.barrio,
            direccion: s.direccion,
            ubicacion_url: s.ubicacion_url,
            trabajos: s.descripcion,
          }));
        }
      }
    })();
  }, [ordenId, solicitudInicial]);

  // Equipos ya usados en otras órdenes del mismo día
  useEffect(() => {
    if (!o?.fecha) return;
    createClient()
      .from("orden_equipos")
      .select("equipo_id, ordenes!inner(id, numero, fecha, estado)")
      .eq("ordenes.fecha", o.fecha)
      .neq("ordenes.estado", "cancelada")
      .then(({ data }) => {
        const m = new Map<number, number>();
        (data ?? []).forEach((r: any) => r.ordenes.id !== ordenId && m.set(r.equipo_id, r.ordenes.numero));
        setOcupados(m);
      });
  }, [o?.fecha, ordenId]);

  const habitual = useMemo(() => {
    const m = new Map<number, number>();
    personal.forEach((p) => p.activo && p.equipo_habitual_id && !m.has(p.equipo_habitual_id) && m.set(p.equipo_habitual_id, p.id));
    return m;
  }, [personal]);

  if (!o || !listo) return <Cargando />;
  const set = (k: keyof Orden, v: any) => setO({ ...o, [k]: v });
  const setLinea = (i: number, cambios: Partial<LineaOrden>) => setLineas(lineas.map((l, j) => (j === i ? { ...l, ...cambios } : l)));

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const validas = lineas.filter((l) => l.equipo_id || l.personal_id);
    if (!validas.length) return setError("Asigná al menos un equipo o una persona.");
    setGuardando(true);
    const sb = createClient();
    const { id: _i, numero, creado_en, creado_por, ...datos } = o as any;
    const fila = limpiarVacios({ ...datos, tipo_servicio_id: datos.tipo_servicio_id ? Number(datos.tipo_servicio_id) : null, orden_dia: datos.orden_dia ? Number(datos.orden_dia) : null });
    const res = ordenId ? await sb.from("ordenes").update(fila).eq("id", ordenId).select().single() : await sb.from("ordenes").insert(fila).select().single();
    if (res.error) {
      setGuardando(false);
      return setError(res.error.message);
    }
    const oid = res.data.id;
    // Líneas: se reemplazan completas
    if (ordenId) await sb.from("orden_equipos").delete().eq("orden_id", oid);
    const filas = validas.map((l, i) =>
      limpiarVacios({
        orden_id: oid,
        equipo_id: l.equipo_id ? Number(l.equipo_id) : null,
        personal_id: l.personal_id ? Number(l.personal_id) : null,
        nro_talonario: l.nro_talonario,
        km_salida: l.km_salida,
        km_vuelta: l.km_vuelta,
        combustible_lts: l.combustible_lts,
        combustible_gs: l.combustible_gs,
        enviado_en: l.enviado_en ?? null,
        posicion: i + 1,
      })
    );
    const r2 = await sb.from("orden_equipos").insert(filas);
    // Pedidos enlazados
    const { data: prev } = await sb.from("orden_solicitudes").select("solicitud_id").eq("orden_id", oid);
    const antes = new Set((prev ?? []).map((p: any) => p.solicitud_id));
    const quitar = Array.from(antes).filter((x) => !pedidos.includes(x));
    const sumar = pedidos.filter((x) => !antes.has(x));
    if (quitar.length) await sb.from("orden_solicitudes").delete().eq("orden_id", oid).in("solicitud_id", quitar);
    if (sumar.length) await sb.from("orden_solicitudes").insert(sumar.map((s) => ({ orden_id: oid, solicitud_id: s })));
    setGuardando(false);
    if (r2.error) return setError(r2.error.message);
    router.replace(`/ordenes/${oid}`);
    router.refresh();
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <div className="card space-y-4 p-5">
        <div className="grid grid-cols-2 gap-2">
          {(["ordinario", "extraordinario"] as const).map((t) => (
            <button type="button" key={t} onClick={() => set("tipo", t)} className={`chip py-3 capitalize ${o.tipo === t ? "chip-on" : ""}`}>{t}</button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Servicio">
            <select className="campo" value={o.tipo_servicio_id ?? ""} onChange={(e) => set("tipo_servicio_id", e.target.value)}>
              <option value="">—</option>
              {tipos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
            </select>
          </Campo>
          <Campo label="Área asignada"><input className="campo" value={o.area_asignada ?? ""} onChange={(e) => set("area_asignada", e.target.value)} /></Campo>
          <Campo label="Día de la misión"><input type="date" required className="campo" value={o.fecha ?? ""} onChange={(e) => set("fecha", e.target.value)} /></Campo>
          <Campo label="Hasta el día (si dura más)"><input type="date" className="campo" value={o.fecha_hasta ?? ""} onChange={(e) => set("fecha_hasta", e.target.value)} /></Campo>
          <Campo label="Desde las"><input type="time" className="campo" value={o.hora_desde?.slice(0, 5) ?? ""} onChange={(e) => set("hora_desde", e.target.value)} /></Campo>
          <Campo label="Hasta las"><input type="time" className="campo" value={o.hora_hasta?.slice(0, 5) ?? ""} onChange={(e) => set("hora_hasta", e.target.value)} /></Campo>
        </div>
      </div>

      <div className="card space-y-4 p-5">
        <h2 className="subtitulo">Lugar y trabajo</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Barrio / destino"><input className="campo" value={o.barrio ?? ""} onChange={(e) => set("barrio", e.target.value)} /></Campo>
          <Campo label="Calle o referencia"><input className="campo" value={o.direccion ?? ""} onChange={(e) => set("direccion", e.target.value)} /></Campo>
        </div>
        <Campo label="Link de ubicación"><input type="url" className="campo" value={o.ubicacion_url ?? ""} onChange={(e) => set("ubicacion_url", e.target.value)} placeholder="https://maps.app.goo.gl/…" /></Campo>
        <Campo label="Trabajos a realizar"><textarea rows={3} required className="campo" value={o.trabajos ?? ""} onChange={(e) => set("trabajos", e.target.value)} /></Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo label="Materiales / cantidades"><input className="campo" value={o.materiales ?? ""} onChange={(e) => set("materiales", e.target.value)} placeholder="Ej.: 4 tubos" /></Campo>
          <Campo label="Nº en la agenda del día"><input type="number" min={1} className="campo" value={o.orden_dia ?? ""} onChange={(e) => set("orden_dia", e.target.value)} placeholder="1, 2, 3…" /></Campo>
          <Campo label="Encargado en el lugar"><input className="campo" value={o.referente ?? ""} onChange={(e) => set("referente", e.target.value)} placeholder="Ej.: Cristian Aveiro (obras)" /></Campo>
          <Campo label="Celular del encargado"><input type="tel" className="campo" value={o.referente_telefono ?? ""} onChange={(e) => set("referente_telefono", e.target.value)} /></Campo>
        </div>
        <Campo label="Funcionarios que acompañan"><input className="campo" value={o.acompanantes ?? ""} onChange={(e) => set("acompanantes", e.target.value)} placeholder="Ej.: Hugo y cuadrilla" /></Campo>
      </div>

      <div className="card space-y-3 p-5">
        <h2 className="subtitulo">Equipos y choferes</h2>
        {lineas.map((l, i) => {
          const eq = l.equipo_id ? mapaEquipos.get(Number(l.equipo_id)) : null;
          const ocupadoEn = l.equipo_id ? ocupados.get(Number(l.equipo_id)) : undefined;
          return (
            <div key={i} className="space-y-3 rounded-2xl bg-crema p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Campo label={`Equipo ${i + 1}`}>
                  <select
                    className="campo"
                    value={l.equipo_id ?? ""}
                    onChange={(e) => {
                      const v = e.target.value ? Number(e.target.value) : null;
                      setLinea(i, { equipo_id: v, personal_id: l.personal_id ?? (v ? habitual.get(v) ?? null : null) });
                    }}
                  >
                    <option value="">— Sin equipo (solo personal) —</option>
                    {equipos.filter((e) => e.estado !== "baja" || e.id === l.equipo_id).map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.tipo} {e.identificador}{e.estado !== "operativo" ? ` (${ESTADO_EQUIPO[e.estado].label})` : ""}{ocupados.has(e.id) ? " · ya asignado" : ""}
                      </option>
                    ))}
                  </select>
                </Campo>
                <Campo label="Chofer / operador">
                  <select className="campo" value={l.personal_id ?? ""} onChange={(e) => setLinea(i, { personal_id: e.target.value ? Number(e.target.value) : null })}>
                    <option value="">—</option>
                    {personal.filter((p) => p.activo).map((p) => <option key={p.id} value={p.id}>{p.nombre}{p.equipo_habitual_id === l.equipo_id && l.equipo_id ? " ★" : ""}</option>)}
                  </select>
                </Campo>
              </div>
              {eq && eq.estado !== "operativo" && (
                <p className="flex items-center gap-2 text-sm font-bold text-red-700"><AlertTriangle size={16} /> Este equipo figura como {ESTADO_EQUIPO[eq.estado].label.toLowerCase()}.</p>
              )}
              {ocupadoEn && <p className="flex items-center gap-2 text-sm font-bold text-obra-dark"><AlertTriangle size={16} /> Ya está asignado ese día en la orden Nº {String(ocupadoEn).padStart(5, "0")}.</p>}
              <details>
                <summary className="cursor-pointer text-sm font-bold text-marca">Km, combustible y nº de talonario</summary>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <Campo label="Nº talonario"><input className="campo" value={l.nro_talonario ?? ""} onChange={(e) => setLinea(i, { nro_talonario: e.target.value })} /></Campo>
                  <Campo label="Km salida"><input type="number" className="campo" value={l.km_salida ?? ""} onChange={(e) => setLinea(i, { km_salida: e.target.value as any })} /></Campo>
                  <Campo label="Km vuelta"><input type="number" className="campo" value={l.km_vuelta ?? ""} onChange={(e) => setLinea(i, { km_vuelta: e.target.value as any })} /></Campo>
                  <Campo label="Combustible (L)"><input type="number" step="0.1" className="campo" value={l.combustible_lts ?? ""} onChange={(e) => setLinea(i, { combustible_lts: e.target.value as any })} /></Campo>
                  <Campo label="Combustible (Gs.)"><input type="number" step="1000" className="campo" value={l.combustible_gs ?? ""} onChange={(e) => setLinea(i, { combustible_gs: e.target.value as any })} /></Campo>
                </div>
              </details>
              {lineas.length > 1 && (
                <button type="button" onClick={() => setLineas(lineas.filter((_, j) => j !== i))} className="btn-chico text-red-700"><Trash2 size={16} /> Quitar</button>
              )}
            </div>
          );
        })}
        <button type="button" onClick={() => setLineas([...lineas, { ...LINEA_VACIA, posicion: lineas.length + 1 }])} className="btn-claro w-full"><Plus size={18} /> Sumar otro equipo</button>
      </div>

      <div className="card space-y-3 p-5">
        <h2 className="subtitulo">Pedidos que atiende</h2>
        {pendientes.length === 0 && <p className="text-sm text-tinta-suave">No hay pedidos pendientes.</p>}
        <div className="max-h-72 space-y-2 overflow-y-auto">
          {pendientes.map((s) => (
            <label key={s.id} className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-3 ${pedidos.includes(s.id) ? "border-marca bg-marca-50" : "border-linea"}`}>
              <input
                type="checkbox"
                className="mt-1 h-5 w-5 accent-marca"
                checked={pedidos.includes(s.id)}
                onChange={(e) => setPedidos(e.target.checked ? [...pedidos, s.id] : pedidos.filter((x) => x !== s.id))}
              />
              <div className="min-w-0 text-sm">
                <div className="font-bold">#{s.id} · {tipos.find((t) => t.id === s.tipo_servicio_id)?.nombre ?? "Pedido"}</div>
                <div className="truncate text-tinta-suave">{[s.barrio, s.direccion, s.solicitante_nombre].filter(Boolean).join(" · ")}</div>
              </div>
            </label>
          ))}
        </div>
      </div>

      {error && <Aviso>{error}</Aviso>}
      <div className="flex gap-3">
        <button type="button" onClick={() => router.back()} className="btn-borde flex-1">Cancelar</button>
        <button disabled={guardando} className="btn-sol flex-1">{guardando ? "Guardando…" : ordenId ? "Guardar cambios" : "Crear orden"}</button>
      </div>
    </form>
  );
}
