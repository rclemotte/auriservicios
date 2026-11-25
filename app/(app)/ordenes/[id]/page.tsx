"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Pencil, Printer, MapPin, Play, CheckCircle2, XCircle, Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCatalogos } from "@/lib/catalogos";
import { mensajeChofer, mensajeComunicacion } from "@/lib/mensajes";
import {
  ESTADO_ORDEN, ESTADO_SOLICITUD, fechaCorta, fechaLarga, gs, hora, numOrden,
  type EstadoOrden, type EstadoSolicitud, type LineaOrden, type Orden,
} from "@/lib/tipos";
import { Badge, Cabecera, Cargando, Dato, Seccion } from "@/components/ui";
import Adjuntos from "@/components/Adjuntos";
import BotonWhatsapp from "@/components/BotonWhatsapp";
import { usePerfil } from "@/components/Shell";

export default function OrdenPage() {
  const { id } = useParams<{ id: string }>();
  const { puedeEditar } = usePerfil();
  const { mapaEquipos, mapaPersonal, mapaTipos, listo } = useCatalogos();
  const [o, setO] = useState<Orden | null>(null);
  const [lineas, setLineas] = useState<LineaOrden[]>([]);
  const [pedidos, setPedidos] = useState<any[]>([]);
  const [contactos, setContactos] = useState<any[]>([]);
  const [cierre, setCierre] = useState("");

  async function cargar() {
    const sb = createClient();
    const [a, b, c, d] = await Promise.all([
      sb.from("ordenes").select("*").eq("id", id).single(),
      sb.from("orden_equipos").select("*").eq("orden_id", id).order("posicion"),
      sb.from("orden_solicitudes").select("solicitudes(*)").eq("orden_id", id),
      sb.from("contactos_aviso").select("*").eq("activo", true).order("nombre"),
    ]);
    setO(a.data);
    setCierre(a.data?.observaciones_cierre ?? "");
    setLineas((b.data as LineaOrden[]) ?? []);
    setPedidos((c.data ?? []).map((r: any) => r.solicitudes).filter(Boolean));
    setContactos(d.data ?? []);
  }

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!o || !listo) return <Cargando />;

  const servicio = o.tipo_servicio_id ? mapaTipos.get(o.tipo_servicio_id)?.nombre : null;
  const ctx = { equipos: mapaEquipos, personal: mapaPersonal, servicio };
  const est = ESTADO_ORDEN[o.estado as EstadoOrden];

  async function marcar(campos: Partial<Orden>) {
    await createClient().from("ordenes").update(campos).eq("id", id);
    cargar();
  }
  async function marcarLinea(lid: number) {
    const ahora = new Date().toISOString();
    const sb = createClient();
    await sb.from("orden_equipos").update({ enviado_en: ahora }).eq("id", lid);
    await sb.from("ordenes").update({ enviado_chofer_en: ahora }).eq("id", id);
    cargar();
  }

  return (
    <>
      <Cabecera
        titulo={`Orden Nº ${numOrden(o)}`}
        subtitulo={`${servicio ?? "Trabajo"} · ${fechaLarga(o.fecha)}`}
        volver="/ordenes"
        accion={
          <>
            <Link href={`/ordenes/${id}/imprimir`} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-white" aria-label="Imprimir"><Printer /></Link>
            {puedeEditar && <Link href={`/ordenes/${id}/editar`} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-marca shadow-flotante" aria-label="Editar"><Pencil /></Link>}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <Seccion titulo="Trabajo">
            <div className="card space-y-4 p-5">
              <div className="flex flex-wrap gap-2">
                <Badge cls={est.cls}>{est.label}</Badge>
                <Badge cls="bg-gray-100 text-tinta-suave">{o.tipo === "ordinario" ? "Ordinario" : "Extraordinario"}</Badge>
                {o.orden_dia && <Badge cls="bg-gray-100 text-tinta-suave">Nº {o.orden_dia} del día</Badge>}
              </div>
              <Dato label="Trabajos a realizar">{o.trabajos}</Dato>
              <div className="grid grid-cols-2 gap-4">
                <Dato label="Lugar">{[o.barrio, o.direccion].filter(Boolean).join(" – ")}</Dato>
                <Dato label="Horario">{o.hora_desde ? `${hora(o.hora_desde)} a ${hora(o.hora_hasta)}` : null}</Dato>
                <Dato label="Hasta el día">{o.fecha_hasta ? fechaCorta(o.fecha_hasta) : null}</Dato>
                <Dato label="Materiales">{o.materiales}</Dato>
                <Dato label="Encargado en el lugar">
                  {o.referente}
                  {o.referente_telefono && <a href={`tel:${o.referente_telefono}`} className="ml-1 inline-flex items-center gap-1 text-marca"><Phone size={14} />{o.referente_telefono}</a>}
                </Dato>
                <Dato label="Acompañan">{o.acompanantes}</Dato>
                <Dato label="Área">{o.area_asignada}</Dato>
              </div>
              {o.ubicacion_url && <a href={o.ubicacion_url} target="_blank" rel="noreferrer" className="btn-claro"><MapPin size={18} /> Ver ubicación</a>}
            </div>
          </Seccion>

          <Seccion titulo="Equipos y choferes">
            <div className="card divide-y divide-linea">
              {lineas.map((l) => {
                const e = l.equipo_id ? mapaEquipos.get(l.equipo_id) : null;
                const p = l.personal_id ? mapaPersonal.get(l.personal_id) : null;
                return (
                  <div key={l.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold">{e ? <Link href={`/equipos/${e.id}`}>{e.tipo} <span className="text-marca">{e.identificador}</span></Link> : "Sin equipo"}</div>
                        <div className="text-sm text-tinta-suave">{p ? <Link href={`/personal/${p.id}`}>{p.nombre}</Link> : "Sin chofer asignado"}</div>
                      </div>
                      <div className="text-right text-xs text-tinta-suave">
                        {l.nro_talonario && <div>Talonario Nº {l.nro_talonario}</div>}
                        {l.km_salida && <div>Km {l.km_salida}{l.km_vuelta ? ` → ${l.km_vuelta} (${l.km_vuelta - l.km_salida} km)` : ""}</div>}
                        {(l.combustible_gs || l.combustible_lts) && <div>{[l.combustible_lts && `${l.combustible_lts} L`, gs(l.combustible_gs)].filter(Boolean).join(" · ")}</div>}
                      </div>
                    </div>
                    {p && (p.whatsapp ? (
                      <BotonWhatsapp tel={p.whatsapp} texto={mensajeChofer(o, l, lineas, ctx)} enviado={l.enviado_en} onEnviado={() => marcarLinea(l.id!)}>
                        Enviar orden a {p.nombre.split(" ")[0]}
                      </BotonWhatsapp>
                    ) : (
                      <p className="rounded-2xl bg-obra-50 p-3 text-sm font-bold text-obra-dark">
                        {p.nombre} no tiene WhatsApp cargado. <Link href={`/personal/${p.id}`} className="underline">Cargarlo</Link>
                      </p>
                    ))}
                  </div>
                );
              })}
            </div>
          </Seccion>
        </div>

        <div>
          <Seccion titulo="Avisar a Comunicación">
            <div className="card space-y-3 p-4">
              <p className="text-sm text-tinta-suave">Para que vayan a sacar fotos y video del trabajo.</p>
              {contactos.map((c) => (
                <BotonWhatsapp key={c.id} tel={c.whatsapp} texto={mensajeComunicacion(o, lineas, ctx)} onEnviado={() => marcar({ enviado_comunicacion_en: new Date().toISOString() })}>
                  Enviar a {c.nombre}{c.area !== "Comunicación" ? ` (${c.area})` : ""}
                </BotonWhatsapp>
              ))}
              <BotonWhatsapp
                variante="borde"
                texto={mensajeComunicacion(o, lineas, ctx)}
                enviado={o.enviado_comunicacion_en}
                onEnviado={() => marcar({ enviado_comunicacion_en: new Date().toISOString() })}
              >
                Elegir chat o grupo
              </BotonWhatsapp>
              {contactos.length === 0 && (
                <p className="text-xs text-tinta-suave">Podés cargar los números de Comunicación en <Link href="/ajustes" className="underline">Ajustes</Link>.</p>
              )}
            </div>
          </Seccion>

          <Seccion titulo="Fotos y videos">
            <Adjuntos ordenId={o.id} momentos={["antes", "despues"]} />
          </Seccion>

          {pedidos.length > 0 && (
            <Seccion titulo="Pedidos que atiende">
              <div className="card divide-y divide-linea">
                {pedidos.map((s) => (
                  <Link key={s.id} href={`/solicitudes/${s.id}`} className="flex items-center justify-between gap-2 p-4">
                    <div className="min-w-0">
                      <div className="font-bold">Pedido #{s.id}</div>
                      <div className="truncate text-sm text-tinta-suave">{[s.solicitante_nombre, s.contacto_telefono, s.barrio].filter(Boolean).join(" · ")}</div>
                    </div>
                    <Badge cls={ESTADO_SOLICITUD[s.estado as EstadoSolicitud].cls}>{ESTADO_SOLICITUD[s.estado as EstadoSolicitud].label}</Badge>
                  </Link>
                ))}
              </div>
            </Seccion>
          )}

          {puedeEditar && (
            <Seccion titulo="Seguimiento">
              <div className="card space-y-3 p-4">
                <textarea rows={2} className="campo" value={cierre} onChange={(e) => setCierre(e.target.value)} placeholder="Notas de cierre: qué se hizo, qué quedó pendiente…" />
                <div className="grid grid-cols-2 gap-2">
                  {o.estado === "programada" && <button onClick={() => marcar({ estado: "en_curso" })} className="btn-claro"><Play size={18} /> En curso</button>}
                  {o.estado !== "realizada" && o.estado !== "cancelada" && (
                    <button onClick={() => marcar({ estado: "realizada", observaciones_cierre: cierre || null })} className="btn-sol"><CheckCircle2 size={18} /> Realizada</button>
                  )}
                  {(o.estado === "realizada" || o.estado === "cancelada") && (
                    <button onClick={() => marcar({ estado: "programada" })} className="btn-borde">Reabrir</button>
                  )}
                  {o.estado !== "cancelada" && o.estado !== "realizada" && (
                    <button onClick={() => confirm("¿Cancelar esta orden?") && marcar({ estado: "cancelada" })} className="btn-borde text-red-700"><XCircle size={18} /> Cancelar</button>
                  )}
                  {cierre !== (o.observaciones_cierre ?? "") && <button onClick={() => marcar({ observaciones_cierre: cierre || null })} className="btn-borde">Guardar nota</button>}
                </div>
              </div>
            </Seccion>
          )}
        </div>
      </div>
    </>
  );
}
