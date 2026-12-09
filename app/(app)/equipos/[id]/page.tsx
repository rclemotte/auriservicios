"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Pencil, Wrench, ListChecks } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCatalogos } from "@/lib/catalogos";
import {
  ESTADO_EQUIPO, ESTADO_ORDEN, TIPOS_EQUIPO, fechaCorta, gs, limpiarVacios, numOrden, type Equipo, type EstadoEquipo, type EstadoOrden,
} from "@/lib/tipos";
import { Aviso, Badge, Cabecera, Campo, Cargando, Dato, Seccion } from "@/components/ui";
import { usePerfil } from "@/components/Shell";

const VACIO: Partial<Equipo> = { clase: "maquina", tipo: "", identificador: "", estado: "operativo", combustible: "diésel" };

export default function EquipoPage() {
  const { id } = useParams<{ id: string }>();
  const nuevo = id === "nuevo";
  const router = useRouter();
  const { puedeEditar } = usePerfil();
  const { personal, recargar: recargarCat } = useCatalogos();
  const [eq, setEq] = useState<Partial<Equipo> | null>(nuevo ? VACIO : null);
  const [editando, setEditando] = useState(nuevo);
  const [operadorId, setOperadorId] = useState<string>("");
  const [historial, setHistorial] = useState<any[]>([]);
  const [mants, setMants] = useState<any[]>([]);
  const [controles, setControles] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (nuevo) return;
    const sb = createClient();
    sb.from("equipos").select("*").eq("id", id).single().then(({ data }) => setEq(data));
    sb.from("orden_equipos")
      .select("id, km_salida, km_vuelta, combustible_gs, personal(nombre), ordenes(id, numero, fecha, barrio, estado, trabajos)")
      .eq("equipo_id", id)
      .order("id", { ascending: false })
      .limit(30)
      .then(({ data }) => setHistorial(data ?? []));
    sb.from("mantenimientos").select("*").eq("equipo_id", id).order("fecha_entrada", { ascending: false }).limit(20).then(({ data }) => setMants(data ?? []));
    sb.from("controles").select("id, fecha, responsable, control_respuestas(resultado)").eq("equipo_id", id).order("fecha", { ascending: false }).limit(10).then(({ data }) => setControles(data ?? []));
  }, [id, nuevo]);

  const operadores = personal.filter((p) => String(p.equipo_habitual_id) === id);
  useEffect(() => {
    if (operadores[0]) setOperadorId(String(operadores[0].id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [personal.length]);

  if (!eq) return <Cargando />;

  const set = (k: keyof Equipo, v: any) => setEq({ ...eq, [k]: v });

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setGuardando(true);
    const sb = createClient();
    const { id: _id, creado_en, ...datos } = eq as any;
    const fila = limpiarVacios({ ...datos, identificador: String(datos.identificador).toUpperCase().trim() });
    const res = nuevo ? await sb.from("equipos").insert(fila).select().single() : await sb.from("equipos").update(fila).eq("id", id).select().single();
    if (res.error) {
      setGuardando(false);
      setError(res.error.code === "23505" ? "Ya existe un equipo con esa chapa o número." : res.error.message);
      return;
    }
    const eid = res.data.id;
    // Operador / chofer habitual
    const actual = operadores[0]?.id;
    if (String(actual ?? "") !== operadorId) {
      if (actual) await sb.from("personal").update({ equipo_habitual_id: null }).eq("id", actual);
      if (operadorId) await sb.from("personal").update({ equipo_habitual_id: eid }).eq("id", Number(operadorId));
      recargarCat();
    }
    setGuardando(false);
    if (nuevo) router.replace(`/equipos/${eid}`);
    else {
      setEq(res.data);
      setEditando(false);
    }
  }

  if (editando) {
    return (
      <>
        <Cabecera titulo={nuevo ? "Nuevo equipo" : `Editar ${eq.identificador}`} volver={nuevo ? "/equipos" : true} />
        <form onSubmit={guardar} className="card space-y-4 p-5">
          <div className="grid grid-cols-2 gap-2">
            {(["maquina", "vehiculo"] as const).map((c) => (
              <button type="button" key={c} onClick={() => set("clase", c)} className={`chip py-3 ${eq.clase === c ? "chip-on" : ""}`}>
                {c === "maquina" ? "Maquinaria" : "Vehículo"}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo label="Tipo">
              <input list="tipos-equipo" required className="campo" value={eq.tipo ?? ""} onChange={(e) => set("tipo", e.target.value)} placeholder="Volquete, Retro, Motoniveladora…" />
              <datalist id="tipos-equipo">{TIPOS_EQUIPO.map((t) => <option key={t} value={t} />)}</datalist>
            </Campo>
            <Campo label={eq.clase === "vehiculo" ? "Chapa Nº" : "Número de máquina"}>
              <input required className="campo uppercase" value={eq.identificador ?? ""} onChange={(e) => set("identificador", e.target.value)} placeholder={eq.clase === "vehiculo" ? "AANK 141" : "M-01"} />
            </Campo>
            <Campo label="Marca y modelo"><input className="campo" value={eq.marca_modelo ?? ""} onChange={(e) => set("marca_modelo", e.target.value)} /></Campo>
            <Campo label="Año"><input type="number" className="campo" value={eq.anio ?? ""} onChange={(e) => set("anio", e.target.value)} /></Campo>
            <Campo label="R.A.S.P. Nº"><input className="campo" value={eq.rasp ?? ""} onChange={(e) => set("rasp", e.target.value)} /></Campo>
            <Campo label="Estado">
              <select className="campo" value={eq.estado} onChange={(e) => set("estado", e.target.value)}>
                {Object.entries(ESTADO_EQUIPO).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </Campo>
            <Campo label={eq.clase === "vehiculo" ? "Chofer habitual" : "Operador habitual"}>
              <select className="campo" value={operadorId} onChange={(e) => setOperadorId(e.target.value)}>
                <option value="">— Sin asignar —</option>
                {personal.filter((p) => p.activo && p.funcion !== "referente").map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
            </Campo>
            <Campo label={eq.clase === "vehiculo" ? "Km actual" : "Horómetro actual"}><input type="number" className="campo" value={eq.km_actual ?? ""} onChange={(e) => set("km_actual", e.target.value)} /></Campo>
          </div>
          <details className="rounded-2xl bg-crema p-4" open={!nuevo}>
            <summary className="cursor-pointer font-bold">Ficha técnica</summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Campo label="Nº de chasis"><input className="campo" value={eq.chasis ?? ""} onChange={(e) => set("chasis", e.target.value)} /></Campo>
              <Campo label="Nº de motor"><input className="campo" value={eq.motor ?? ""} onChange={(e) => set("motor", e.target.value)} /></Campo>
              <Campo label="Color"><input className="campo" value={eq.color ?? ""} onChange={(e) => set("color", e.target.value)} /></Campo>
              <Campo label="Combustible"><input className="campo" value={eq.combustible ?? ""} onChange={(e) => set("combustible", e.target.value)} /></Campo>
              <Campo label="Capacidad"><input className="campo" value={eq.capacidad ?? ""} onChange={(e) => set("capacidad", e.target.value)} placeholder="6 m³, 12 t…" /></Campo>
              <Campo label="Consumo estimado (L x 100 km u hora)"><input type="number" step="0.1" className="campo" value={eq.consumo_100km ?? ""} onChange={(e) => set("consumo_100km", e.target.value)} /></Campo>
              <Campo label="Vence habilitación"><input type="date" className="campo" value={eq.vto_habilitacion ?? ""} onChange={(e) => set("vto_habilitacion", e.target.value)} /></Campo>
              <Campo label="Vence seguro"><input type="date" className="campo" value={eq.vto_seguro ?? ""} onChange={(e) => set("vto_seguro", e.target.value)} /></Campo>
            </div>
          </details>
          <Campo label="Observaciones"><textarea rows={3} className="campo" value={eq.observaciones ?? ""} onChange={(e) => set("observaciones", e.target.value)} /></Campo>
          {error && <Aviso>{error}</Aviso>}
          <div className="flex gap-3">
            {!nuevo && <button type="button" onClick={() => setEditando(false)} className="btn-borde flex-1">Cancelar</button>}
            <button disabled={guardando} className="btn-sol flex-1">{guardando ? "Guardando…" : "Guardar"}</button>
          </div>
        </form>
      </>
    );
  }

  const est = ESTADO_EQUIPO[eq.estado as EstadoEquipo];
  return (
    <>
      <Cabecera
        titulo={`${eq.tipo} ${eq.identificador}`}
        subtitulo={eq.marca_modelo ?? (eq.clase === "maquina" ? "Maquinaria" : "Vehículo")}
        volver="/equipos"
        accion={puedeEditar && (
          <button onClick={() => setEditando(true)} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-marca shadow-flotante" aria-label="Editar"><Pencil /></button>
        )}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div>
          <Seccion titulo="Ficha">
            <div className="card grid grid-cols-2 gap-4 p-5">
              <Dato label="Estado"><Badge cls={est.cls}>{est.label}</Badge></Dato>
              <Dato label={eq.clase === "vehiculo" ? "Chofer habitual" : "Operador habitual"}>
                {operadores.length ? operadores.map((p) => <Link key={p.id} className="block text-marca underline" href={`/personal/${p.id}`}>{p.nombre}</Link>) : "Sin asignar"}
              </Dato>
              <Dato label={eq.clase === "vehiculo" ? "Chapa" : "Nº de máquina"}>{eq.identificador}</Dato>
              <Dato label="R.A.S.P.">{eq.rasp}</Dato>
              <Dato label="Año">{eq.anio}</Dato>
              <Dato label={eq.clase === "vehiculo" ? "Km actual" : "Horómetro"}>{eq.km_actual?.toLocaleString("es-PY")}</Dato>
              <Dato label="Chasis">{eq.chasis}</Dato>
              <Dato label="Motor">{eq.motor}</Dato>
              <Dato label="Color">{eq.color}</Dato>
              <Dato label="Combustible">{eq.combustible}</Dato>
              <Dato label="Capacidad">{eq.capacidad}</Dato>
              <Dato label="Consumo est.">{eq.consumo_100km ? `${eq.consumo_100km} L` : null}</Dato>
              <Dato label="Vence habilitación">{fechaCorta(eq.vto_habilitacion)}</Dato>
              <Dato label="Vence seguro">{fechaCorta(eq.vto_seguro)}</Dato>
              <div className="col-span-2"><Dato label="Observaciones">{eq.observaciones}</Dato></div>
            </div>
          </Seccion>

          <Seccion titulo="Taller y gomería" accion={puedeEditar && <Link href={`/taller?equipo=${id}`} className="btn-chico bg-marca-50 text-marca"><Wrench size={16} /> Registrar</Link>}>
            {mants.length === 0 ? (
              <p className="card p-4 text-sm text-tinta-suave">Sin registros de mantenimiento.</p>
            ) : (
              <div className="card divide-y divide-linea">
                {mants.map((m) => (
                  <div key={m.id} className="p-4">
                    <div className="flex justify-between gap-2">
                      <span className="font-bold capitalize">{m.tipo === "gomeria" ? "Gomería" : m.tipo}</span>
                      <Badge cls={m.estado === "abierto" ? "bg-obra-50 text-obra-dark" : "bg-marca-50 text-marca"}>{m.estado === "abierto" ? "En curso" : "Cerrado"}</Badge>
                    </div>
                    <div className="text-sm">{m.descripcion}</div>
                    <div className="text-xs text-tinta-suave">{[fechaCorta(m.fecha_entrada), m.proveedor, gs(m.costo_gs)].filter(Boolean).join(" · ")}</div>
                  </div>
                ))}
              </div>
            )}
          </Seccion>

          <Seccion titulo="Controles semanales" accion={puedeEditar && <Link href={`/controles/nuevo?equipo=${id}`} className="btn-chico bg-marca-50 text-marca"><ListChecks size={16} /> Nuevo control</Link>}>
            {controles.length === 0 ? (
              <p className="card p-4 text-sm text-tinta-suave">Todavía no se hizo ningún control.</p>
            ) : (
              <div className="card divide-y divide-linea">
                {controles.map((c) => {
                  const malos = c.control_respuestas.filter((r: any) => r.resultado !== "ok").length;
                  return (
                    <Link key={c.id} href={`/controles/${c.id}`} className="flex justify-between p-4">
                      <span className="font-bold">{fechaCorta(c.fecha)} <span className="font-semibold text-tinta-suave">· {c.responsable}</span></span>
                      <Badge cls={malos ? "bg-obra-50 text-obra-dark" : "bg-marca-50 text-marca"}>{malos ? `${malos} observados` : "Todo OK"}</Badge>
                    </Link>
                  );
                })}
              </div>
            )}
          </Seccion>
        </div>

        <Seccion titulo="Historial de trabajos">
          {historial.length === 0 ? (
            <p className="card p-4 text-sm text-tinta-suave">Este equipo todavía no tiene órdenes.</p>
          ) : (
            <div className="card divide-y divide-linea">
              {historial.map((h) => h.ordenes && (
                <Link key={h.id} href={`/ordenes/${h.ordenes.id}`} className="block p-4 active:bg-marca-50">
                  <div className="flex justify-between gap-2">
                    <span className="font-bold">Nº {numOrden(h.ordenes)} · {fechaCorta(h.ordenes.fecha)}</span>
                    <Badge cls={ESTADO_ORDEN[h.ordenes.estado as EstadoOrden].cls}>{ESTADO_ORDEN[h.ordenes.estado as EstadoOrden].label}</Badge>
                  </div>
                  <div className="truncate text-sm">{[h.ordenes.barrio, h.personal?.nombre].filter(Boolean).join(" · ")}</div>
                  {(h.km_salida || h.combustible_gs) && (
                    <div className="text-xs text-tinta-suave">{[h.km_salida && `Km ${h.km_salida}${h.km_vuelta ? "→" + h.km_vuelta : ""}`, gs(h.combustible_gs)].filter(Boolean).join(" · ")}</div>
                  )}
                </Link>
              ))}
            </div>
          )}
        </Seccion>
      </div>
    </>
  );
}
