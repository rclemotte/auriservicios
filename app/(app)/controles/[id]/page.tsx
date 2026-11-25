"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useCatalogos } from "@/lib/catalogos";
import { fechaCorta, hoyISO, limpiarVacios } from "@/lib/tipos";
import { Aviso, Cabecera, Campo, Cargando, Dato } from "@/components/ui";

type Item = { id: number; nombre: string; aplica_a: string; posicion: number; activo: boolean };
type Resp = { resultado: "ok" | "observado" | "mal"; nota?: string };

const OPCIONES: [Resp["resultado"], string, string][] = [
  ["ok", "Bien", "border-marca bg-marca text-white"],
  ["observado", "Revisar", "border-obra bg-obra text-tinta"],
  ["mal", "Mal", "border-red-600 bg-red-600 text-white"],
];

function Control() {
  const { id } = useParams<{ id: string }>();
  const nuevo = id === "nuevo";
  const sp = useSearchParams();
  const router = useRouter();
  const { equipos, mapaEquipos, recargar } = useCatalogos();
  const [items, setItems] = useState<Item[]>([]);
  const [cab, setCab] = useState<any>(nuevo ? { equipo_id: sp.get("equipo") ?? "", fecha: hoyISO() } : null);
  const [resp, setResp] = useState<Record<number, Resp>>({});
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const sb = createClient();
    sb.from("items_control").select("*").order("posicion").then(({ data }) => setItems((data as Item[]) ?? []));
    if (!nuevo) {
      sb.from("controles").select("*, control_respuestas(*)").eq("id", id).single().then(({ data }) => {
        setCab(data);
        const r: Record<number, Resp> = {};
        (data?.control_respuestas ?? []).forEach((x: any) => (r[x.item_id] = { resultado: x.resultado, nota: x.nota }));
        setResp(r);
      });
    }
  }, [id, nuevo]);

  if (!cab) return <Cargando />;
  const eq = cab.equipo_id ? mapaEquipos.get(Number(cab.equipo_id)) : null;
  const aplicables = items.filter((i) => (i.activo || resp[i.id]) && (i.aplica_a === "todos" || !eq || i.aplica_a === eq.clase));

  if (!nuevo) {
    return (
      <>
        <Cabecera titulo={eq ? `Control ${eq.tipo} ${eq.identificador}` : "Control"} subtitulo={fechaCorta(cab.fecha)} volver="/controles" />
        <div className="card mb-4 grid grid-cols-2 gap-4 p-5">
          <Dato label="Responsable">{cab.responsable}</Dato>
          <Dato label="Km / horómetro">{cab.km}</Dato>
          <div className="col-span-2"><Dato label="Observaciones">{cab.observaciones}</Dato></div>
        </div>
        <div className="card divide-y divide-linea">
          {aplicables.filter((i) => resp[i.id]).map((i) => {
            const o = OPCIONES.find((x) => x[0] === resp[i.id].resultado)!;
            return (
              <div key={i.id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <div className="font-semibold">{i.nombre}</div>
                  {resp[i.id].nota && <div className="text-sm text-tinta-suave">{resp[i.id].nota}</div>}
                </div>
                <span className={`rounded-full border-2 px-3 py-1 text-xs font-extrabold ${o[2]}`}>{o[1]}</span>
              </div>
            );
          })}
        </div>
      </>
    );
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const faltan = aplicables.filter((i) => !resp[i.id]);
    if (faltan.length) return setError(`Faltan ${faltan.length} ítems por revisar.`);
    setGuardando(true);
    const sb = createClient();
    const { data, error } = await sb.from("controles").insert(limpiarVacios({ ...cab, equipo_id: Number(cab.equipo_id) })).select().single();
    if (error) {
      setGuardando(false);
      return setError(error.message);
    }
    const r = await sb.from("control_respuestas").insert(aplicables.map((i) => ({ control_id: data.id, item_id: i.id, resultado: resp[i.id].resultado, nota: resp[i.id].nota || null })));
    if (cab.km && eq && (!eq.km_actual || Number(cab.km) > eq.km_actual)) {
      await sb.from("equipos").update({ km_actual: Number(cab.km) }).eq("id", eq.id);
      recargar();
    }
    setGuardando(false);
    if (r.error) return setError(r.error.message);
    router.replace(`/controles/${data.id}`);
  }

  return (
    <>
      <Cabecera titulo="Nuevo control" subtitulo="Revisión semanal" volver />
      <form onSubmit={guardar} className="space-y-4">
        <div className="card grid gap-4 p-5 sm:grid-cols-2">
          <Campo label="Equipo">
            <select required className="campo" value={cab.equipo_id} onChange={(e) => setCab({ ...cab, equipo_id: e.target.value })}>
              <option value="">Elegí…</option>
              {equipos.filter((e) => e.estado !== "baja").map((e) => <option key={e.id} value={e.id}>{e.tipo} {e.identificador}</option>)}
            </select>
          </Campo>
          <Campo label="Fecha"><input type="date" className="campo" value={cab.fecha} onChange={(e) => setCab({ ...cab, fecha: e.target.value })} /></Campo>
          <Campo label="Responsable del control"><input className="campo" value={cab.responsable ?? ""} onChange={(e) => setCab({ ...cab, responsable: e.target.value })} /></Campo>
          <Campo label="Km / horómetro"><input type="number" className="campo" value={cab.km ?? ""} onChange={(e) => setCab({ ...cab, km: e.target.value })} /></Campo>
        </div>
        <div className="card divide-y divide-linea">
          {aplicables.map((i) => (
            <div key={i.id} className="space-y-2 p-4">
              <div className="font-semibold">{i.nombre}</div>
              <div className="grid grid-cols-3 gap-2">
                {OPCIONES.map(([v, l, cls]) => (
                  <button
                    type="button"
                    key={v}
                    onClick={() => setResp({ ...resp, [i.id]: { ...resp[i.id], resultado: v } })}
                    className={`rounded-2xl border-2 py-2.5 text-sm font-extrabold ${resp[i.id]?.resultado === v ? cls : "border-linea bg-white text-tinta-suave"}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
              {resp[i.id] && resp[i.id].resultado !== "ok" && (
                <input className="campo" placeholder="¿Qué se vio?" value={resp[i.id].nota ?? ""} onChange={(e) => setResp({ ...resp, [i.id]: { ...resp[i.id], nota: e.target.value } })} />
              )}
            </div>
          ))}
        </div>
        <div className="card p-5">
          <Campo label="Observaciones generales"><textarea rows={2} className="campo" value={cab.observaciones ?? ""} onChange={(e) => setCab({ ...cab, observaciones: e.target.value })} /></Campo>
        </div>
        {error && <Aviso>{error}</Aviso>}
        <button disabled={guardando} className="btn-sol w-full">{guardando ? "Guardando…" : "Guardar control"}</button>
      </form>
    </>
  );
}

export default function ControlPage() {
  return (
    <Suspense fallback={<Cargando />}>
      <Control />
    </Suspense>
  );
}
