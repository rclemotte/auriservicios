"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Pencil, Phone, MessageCircle, MapPin, ClipboardPlus, Link2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCatalogos } from "@/lib/catalogos";
import {
  ESTADO_ORDEN, ESTADO_SOLICITUD, PRIORIDADES, SOLICITANTES, enlaceWhatsapp, fechaCorta, fechaHora, limpiarVacios, numOrden,
  type EstadoOrden, type EstadoSolicitud, type Solicitud,
} from "@/lib/tipos";
import { Aviso, Badge, Cabecera, Campo, Cargando, Dato, Seccion } from "@/components/ui";
import Adjuntos from "@/components/Adjuntos";
import { usePerfil } from "@/components/Shell";

function ahoraLocal() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}
function aLocal(iso: string) {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export default function SolicitudPage() {
  const { id } = useParams<{ id: string }>();
  const nuevo = id === "nueva";
  const router = useRouter();
  const { puedeEditar } = usePerfil();
  const { tipos, mapaTipos } = useCatalogos();
  const [s, setS] = useState<Partial<Solicitud> | null>(
    nuevo ? { solicitante_tipo: "ciudadano", prioridad: "normal", estado: "pendiente", ubicacion_confirmada: false } : null
  );
  const [fechaLocal, setFechaLocal] = useState(ahoraLocal());
  const [editando, setEditando] = useState(nuevo);
  const [ordenes, setOrdenes] = useState<any[]>([]);
  const [abiertas, setAbiertas] = useState<any[]>([]);
  const [otras, setOtras] = useState<Solicitud[]>([]);
  const [barrios, setBarrios] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [enlazar, setEnlazar] = useState("");

  async function cargar() {
    const sb = createClient();
    if (!nuevo) {
      const { data } = await sb.from("solicitudes").select("*").eq("id", id).single();
      setS(data);
      if (data) setFechaLocal(aLocal(data.fecha_hora));
      const { data: os } = await sb.from("orden_solicitudes").select("ordenes(id, numero, fecha, estado, barrio)").eq("solicitud_id", id);
      setOrdenes((os ?? []).map((r: any) => r.ordenes).filter(Boolean));
      const { data: ab } = await sb.from("ordenes").select("id, numero, fecha, barrio").in("estado", ["programada", "en_curso"]).order("fecha").limit(50);
      setAbiertas(ab ?? []);
    }
    const { data: ps } = await sb.from("solicitudes").select("id, barrio, fecha_hora, tipo_servicio_id, estado").order("id", { ascending: false }).limit(200);
    setOtras((ps as any) ?? []);
    setBarrios(Array.from(new Set((ps ?? []).map((p: any) => p.barrio).filter(Boolean))) as string[]);
  }

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!s) return <Cargando />;
  const set = (k: keyof Solicitud, v: any) => setS({ ...s, [k]: v });

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setGuardando(true);
    const sb = createClient();
    const { id: _i, creado_en, creado_por, ...datos } = s as any;
    const fila = limpiarVacios({
      ...datos,
      fecha_hora: new Date(fechaLocal).toISOString(),
      tipo_servicio_id: datos.tipo_servicio_id ? Number(datos.tipo_servicio_id) : null,
      relacionada_id: datos.relacionada_id ? Number(datos.relacionada_id) : null,
    });
    const res = nuevo ? await sb.from("solicitudes").insert(fila).select().single() : await sb.from("solicitudes").update(fila).eq("id", id).select().single();
    setGuardando(false);
    if (res.error) return setError(res.error.message);
    if (nuevo) router.replace(`/solicitudes/${res.data.id}`);
    else {
      setS(res.data);
      setEditando(false);
    }
  }

  async function cambiarEstado(estado: string) {
    await createClient().from("solicitudes").update({ estado }).eq("id", id);
    cargar();
  }

  async function enlazarOrden() {
    if (!enlazar) return;
    await createClient().from("orden_solicitudes").insert({ orden_id: Number(enlazar), solicitud_id: Number(id) });
    setEnlazar("");
    cargar();
  }

  if (editando) {
    return (
      <>
        <Cabecera titulo={nuevo ? "Nuevo pedido" : `Editar pedido #${id}`} volver={nuevo ? "/solicitudes" : true} />
        <form onSubmit={guardar} className="space-y-4">
          <div className="card space-y-4 p-5">
            <h2 className="subtitulo">¿Qué se pide?</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo label="Tipo de servicio">
                <select required className="campo" value={s.tipo_servicio_id ?? ""} onChange={(e) => set("tipo_servicio_id", e.target.value)}>
                  <option value="">Elegí…</option>
                  {tipos.filter((t) => t.activo || t.id === s.tipo_servicio_id).map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                </select>
              </Campo>
              <Campo label="Fecha y hora del pedido"><input type="datetime-local" required className="campo" value={fechaLocal} onChange={(e) => setFechaLocal(e.target.value)} /></Campo>
            </div>
            <Campo label="Detalle"><textarea rows={3} className="campo" value={s.descripcion ?? ""} onChange={(e) => set("descripcion", e.target.value)} placeholder="Ej.: retiro de arena acumulada y luego retiro de poda" /></Campo>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo label="Prioridad">
                <select className="campo" value={s.prioridad} onChange={(e) => set("prioridad", e.target.value)}>
                  {Object.entries(PRIORIDADES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </Campo>
              <Campo label="Relacionado con otro pedido">
                <select className="campo" value={s.relacionada_id ?? ""} onChange={(e) => set("relacionada_id", e.target.value)}>
                  <option value="">— Ninguno —</option>
                  {otras.filter((o) => String(o.id) !== id).map((o) => (
                    <option key={o.id} value={o.id}>#{o.id} · {mapaTipos.get(o.tipo_servicio_id ?? -1)?.nombre ?? "Pedido"} · {o.barrio ?? ""}</option>
                  ))}
                </select>
              </Campo>
            </div>
          </div>

          <div className="card space-y-4 p-5">
            <h2 className="subtitulo">¿Quién lo pide?</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo label="Solicitante">
                <select className="campo" value={s.solicitante_tipo} onChange={(e) => set("solicitante_tipo", e.target.value)}>
                  {Object.entries(SOLICITANTES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </Campo>
              <Campo label="Nombre del solicitante"><input className="campo" value={s.solicitante_nombre ?? ""} onChange={(e) => set("solicitante_nombre", e.target.value)} placeholder='Ej.: Comisión "Mbarete"' /></Campo>
              <Campo label="Persona de contacto"><input className="campo" value={s.contacto_nombre ?? ""} onChange={(e) => set("contacto_nombre", e.target.value)} /></Campo>
              <Campo label="Celular de contacto"><input type="tel" className="campo" value={s.contacto_telefono ?? ""} onChange={(e) => set("contacto_telefono", e.target.value)} placeholder="0991 123 456" /></Campo>
            </div>
          </div>

          <div className="card space-y-4 p-5">
            <h2 className="subtitulo">¿Dónde?</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo label="Barrio / compañía">
                <input list="barrios" className="campo" value={s.barrio ?? ""} onChange={(e) => set("barrio", e.target.value)} />
                <datalist id="barrios">{barrios.map((b) => <option key={b} value={b} />)}</datalist>
              </Campo>
              <Campo label="Calle o referencia"><input className="campo" value={s.direccion ?? ""} onChange={(e) => set("direccion", e.target.value)} /></Campo>
            </div>
            <Campo label="Link de ubicación (Google Maps o WhatsApp)"><input type="url" className="campo" value={s.ubicacion_url ?? ""} onChange={(e) => set("ubicacion_url", e.target.value)} placeholder="https://maps.app.goo.gl/…" /></Campo>
            <label className="flex items-center gap-3 font-bold">
              <input type="checkbox" className="h-5 w-5 accent-marca" checked={!!s.ubicacion_confirmada} onChange={(e) => set("ubicacion_confirmada", e.target.checked)} /> Ubicación confirmada
            </label>
          </div>

          <div className="card p-5">
            <Campo label="Observaciones"><textarea rows={2} className="campo" value={s.observaciones ?? ""} onChange={(e) => set("observaciones", e.target.value)} placeholder="Ej.: pedir ubicación, ir a mirar" /></Campo>
          </div>
          {nuevo && <p className="px-1 text-sm text-tinta-suave">Después de guardar vas a poder agregar fotos y videos.</p>}
          {error && <Aviso>{error}</Aviso>}
          <div className="flex gap-3">
            {!nuevo && <button type="button" onClick={() => setEditando(false)} className="btn-borde flex-1">Cancelar</button>}
            <button disabled={guardando} className="btn-sol flex-1">{guardando ? "Guardando…" : "Guardar pedido"}</button>
          </div>
        </form>
      </>
    );
  }

  const est = ESTADO_SOLICITUD[s.estado as EstadoSolicitud];
  const rel = s.relacionada_id ? otras.find((o) => o.id === s.relacionada_id) : null;
  return (
    <>
      <Cabecera
        titulo={mapaTipos.get(s.tipo_servicio_id ?? -1)?.nombre ?? "Pedido"}
        subtitulo={`Pedido #${id} · ${fechaHora(s.fecha_hora)}`}
        volver="/solicitudes"
        accion={puedeEditar && (
          <button onClick={() => setEditando(true)} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-marca shadow-flotante" aria-label="Editar"><Pencil /></button>
        )}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <Seccion titulo="Detalle">
            <div className="card space-y-4 p-5">
              <div className="flex flex-wrap gap-2">
                <Badge cls={est.cls}>{est.label}</Badge>
                <Badge cls={PRIORIDADES[s.prioridad ?? "normal"].cls}>Prioridad {PRIORIDADES[s.prioridad ?? "normal"].label.toLowerCase()}</Badge>
                <Badge cls={s.ubicacion_confirmada ? "bg-marca-50 text-marca" : "bg-obra-50 text-obra-dark"}>{s.ubicacion_confirmada ? "Ubicación confirmada" : "Falta confirmar ubicación"}</Badge>
              </div>
              <Dato label="Pedido">{s.descripcion}</Dato>
              <div className="grid grid-cols-2 gap-4">
                <Dato label="Solicitante">{SOLICITANTES[s.solicitante_tipo ?? "otro"]}{s.solicitante_nombre ? `: ${s.solicitante_nombre}` : ""}</Dato>
                <Dato label="Contacto">{[s.contacto_nombre, s.contacto_telefono].filter(Boolean).join(" · ")}</Dato>
                <Dato label="Barrio">{s.barrio}</Dato>
                <Dato label="Calle / referencia">{s.direccion}</Dato>
              </div>
              {rel && <Dato label="Relacionado con"><Link className="text-marca underline" href={`/solicitudes/${rel.id}`}>Pedido #{rel.id} {rel.barrio ? `· ${rel.barrio}` : ""}</Link></Dato>}
              <Dato label="Observaciones">{s.observaciones}</Dato>
              <div className="flex flex-wrap gap-2">
                {s.ubicacion_url && <a href={s.ubicacion_url} target="_blank" rel="noreferrer" className="btn-claro"><MapPin size={18} /> Ver ubicación</a>}
                {s.contacto_telefono && <a href={`tel:${s.contacto_telefono}`} className="btn-borde"><Phone size={18} /> Llamar</a>}
                {s.contacto_telefono && <a href={enlaceWhatsapp(s.contacto_telefono, "")} target="_blank" rel="noreferrer" className="btn bg-wa text-white"><MessageCircle size={18} /> WhatsApp</a>}
              </div>
            </div>
          </Seccion>
          <Seccion titulo="Fotos y videos">
            <Adjuntos solicitudId={Number(id)} />
          </Seccion>
        </div>

        <div>
          <Seccion titulo="Órdenes de trabajo">
            <div className="card space-y-3 p-4">
              {ordenes.length === 0 && <p className="text-sm text-tinta-suave">Este pedido todavía no tiene una orden.</p>}
              {ordenes.map((o) => (
                <Link key={o.id} href={`/ordenes/${o.id}`} className="flex items-center justify-between rounded-2xl bg-crema p-3">
                  <span className="font-bold">Nº {numOrden(o)} · {fechaCorta(o.fecha)}</span>
                  <Badge cls={ESTADO_ORDEN[o.estado as EstadoOrden].cls}>{ESTADO_ORDEN[o.estado as EstadoOrden].label}</Badge>
                </Link>
              ))}
              {puedeEditar && s.estado !== "cancelada" && (
                <>
                  <Link href={`/ordenes/nueva?solicitud=${id}`} className="btn-sol w-full"><ClipboardPlus size={18} /> Crear orden de trabajo</Link>
                  {abiertas.length > 0 && (
                    <div className="flex gap-2">
                      <select className="campo flex-1" value={enlazar} onChange={(e) => setEnlazar(e.target.value)}>
                        <option value="">Sumar a una orden ya programada…</option>
                        {abiertas.filter((a) => !ordenes.some((o) => o.id === a.id)).map((a) => (
                          <option key={a.id} value={a.id}>Nº {numOrden(a)} · {fechaCorta(a.fecha)} · {a.barrio ?? ""}</option>
                        ))}
                      </select>
                      <button onClick={enlazarOrden} disabled={!enlazar} className="btn-claro" aria-label="Enlazar"><Link2 size={18} /></button>
                    </div>
                  )}
                </>
              )}
            </div>
          </Seccion>
          {puedeEditar && (
            <div className="flex gap-2">
              {s.estado !== "cancelada" ? (
                <button onClick={() => confirm("¿Cancelar este pedido?") && cambiarEstado("cancelada")} className="btn-borde flex-1 text-red-700">Cancelar pedido</button>
              ) : (
                <button onClick={() => cambiarEstado("pendiente")} className="btn-borde flex-1">Reabrir pedido</button>
              )}
              {s.estado === "pendiente" && <button onClick={() => cambiarEstado("realizada")} className="btn-borde flex-1">Marcar realizado</button>}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
