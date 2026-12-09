"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Pencil, MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCatalogos } from "@/lib/catalogos";
import { ESTADO_ORDEN, FUNCIONES, enlaceWhatsapp, fechaCorta, limpiarVacios, numOrden, type EstadoOrden, type Persona } from "@/lib/tipos";
import { Aviso, Badge, Cabecera, Campo, Cargando, Dato, Seccion } from "@/components/ui";
import { usePerfil } from "@/components/Shell";

const VACIO: Partial<Persona> = { nombre: "", funcion: "chofer", activo: true };

export default function PersonaPage() {
  const { id } = useParams<{ id: string }>();
  const nuevo = id === "nuevo";
  const router = useRouter();
  const { puedeEditar } = usePerfil();
  const { equipos, mapaEquipos } = useCatalogos();
  const [p, setP] = useState<Partial<Persona> | null>(nuevo ? VACIO : null);
  const [editando, setEditando] = useState(nuevo);
  const [historial, setHistorial] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (nuevo) return;
    const sb = createClient();
    sb.from("personal").select("*").eq("id", id).single().then(({ data }) => setP(data));
    sb.from("orden_equipos")
      .select("id, equipos(tipo, identificador), ordenes(id, numero, fecha, barrio, estado)")
      .eq("personal_id", id)
      .order("id", { ascending: false })
      .limit(30)
      .then(({ data }) => setHistorial(data ?? []));
  }, [id, nuevo]);

  if (!p) return <Cargando />;
  const set = (k: keyof Persona, v: any) => setP({ ...p, [k]: v });

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setGuardando(true);
    const sb = createClient();
    const { id: _id, creado_en, ...datos } = p as any;
    const fila = limpiarVacios({ ...datos, equipo_habitual_id: datos.equipo_habitual_id ? Number(datos.equipo_habitual_id) : null });
    const res = nuevo ? await sb.from("personal").insert(fila).select().single() : await sb.from("personal").update(fila).eq("id", id).select().single();
    setGuardando(false);
    if (res.error) return setError(res.error.message);
    if (nuevo) router.replace(`/personal/${res.data.id}`);
    else {
      setP(res.data);
      setEditando(false);
    }
  }

  if (editando) {
    return (
      <>
        <Cabecera titulo={nuevo ? "Nueva persona" : `Editar ${p.nombre}`} volver={nuevo ? "/personal" : true} />
        <form onSubmit={guardar} className="card space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo label="Nombre y apellido" className="sm:col-span-2"><input required className="campo" value={p.nombre ?? ""} onChange={(e) => set("nombre", e.target.value)} /></Campo>
            <Campo label="C.I. Nº"><input className="campo" value={p.ci ?? ""} onChange={(e) => set("ci", e.target.value)} placeholder="2.034.513" /></Campo>
            <Campo label="WhatsApp"><input type="tel" className="campo" value={p.whatsapp ?? ""} onChange={(e) => set("whatsapp", e.target.value)} placeholder="0981 123 456" /></Campo>
            <Campo label="Función">
              <select className="campo" value={p.funcion} onChange={(e) => set("funcion", e.target.value)}>
                {Object.entries(FUNCIONES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Campo>
            <Campo label="Equipo habitual">
              <select className="campo" value={p.equipo_habitual_id ?? ""} onChange={(e) => set("equipo_habitual_id", e.target.value)}>
                <option value="">— Ninguno —</option>
                {equipos.map((e) => <option key={e.id} value={e.id}>{e.tipo} {e.identificador}</option>)}
              </select>
            </Campo>
          </div>
          <label className="flex items-center gap-3 font-bold">
            <input type="checkbox" className="h-5 w-5 accent-marca" checked={!!p.activo} onChange={(e) => set("activo", e.target.checked)} /> Activo
          </label>
          <Campo label="Observaciones"><textarea rows={3} className="campo" value={p.observaciones ?? ""} onChange={(e) => set("observaciones", e.target.value)} /></Campo>
          {error && <Aviso>{error}</Aviso>}
          <div className="flex gap-3">
            {!nuevo && <button type="button" onClick={() => setEditando(false)} className="btn-borde flex-1">Cancelar</button>}
            <button disabled={guardando} className="btn-sol flex-1">{guardando ? "Guardando…" : "Guardar"}</button>
          </div>
        </form>
      </>
    );
  }

  const e = p.equipo_habitual_id ? mapaEquipos.get(p.equipo_habitual_id) : null;
  return (
    <>
      <Cabecera
        titulo={p.nombre ?? ""}
        subtitulo={FUNCIONES[p.funcion ?? "chofer"] + (p.activo ? "" : " · Inactivo")}
        volver="/personal"
        accion={puedeEditar && (
          <button onClick={() => setEditando(true)} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-marca shadow-flotante" aria-label="Editar"><Pencil /></button>
        )}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Seccion titulo="Datos">
          <div className="card space-y-4 p-5">
            <div className="grid grid-cols-2 gap-4">
              <Dato label="C.I.">{p.ci}</Dato>
              <Dato label="WhatsApp">{p.whatsapp ?? "Sin cargar"}</Dato>
              <Dato label="Equipo habitual">{e ? <Link className="text-marca underline" href={`/equipos/${e.id}`}>{e.tipo} {e.identificador}</Link> : "Ninguno"}</Dato>
            </div>
            <Dato label="Observaciones">{p.observaciones}</Dato>
            {p.whatsapp && (
              <a href={enlaceWhatsapp(p.whatsapp, "")} target="_blank" rel="noreferrer" className="btn w-full bg-wa text-white">
                <MessageCircle size={20} /> Abrir chat de WhatsApp
              </a>
            )}
          </div>
        </Seccion>
        <Seccion titulo="Últimos trabajos">
          {historial.length === 0 ? (
            <p className="card p-4 text-sm text-tinta-suave">Todavía no tiene órdenes asignadas.</p>
          ) : (
            <div className="card divide-y divide-linea">
              {historial.map((h) => h.ordenes && (
                <Link key={h.id} href={`/ordenes/${h.ordenes.id}`} className="block p-4 active:bg-marca-50">
                  <div className="flex justify-between gap-2">
                    <span className="font-bold">Nº {numOrden(h.ordenes)} · {fechaCorta(h.ordenes.fecha)}</span>
                    <Badge cls={ESTADO_ORDEN[h.ordenes.estado as EstadoOrden].cls}>{ESTADO_ORDEN[h.ordenes.estado as EstadoOrden].label}</Badge>
                  </div>
                  <div className="text-sm text-tinta-suave">{[h.equipos && `${h.equipos.tipo} ${h.equipos.identificador}`, h.ordenes.barrio].filter(Boolean).join(" · ")}</div>
                </Link>
              ))}
            </div>
          )}
        </Seccion>
      </div>
    </>
  );
}
