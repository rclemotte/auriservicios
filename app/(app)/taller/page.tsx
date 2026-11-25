"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Wrench, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCatalogos } from "@/lib/catalogos";
import { fechaCorta, gs, hoyISO, limpiarVacios } from "@/lib/tipos";
import { Aviso, Badge, Cabecera, Campo, Cargando, Chips, Vacio } from "@/components/ui";
import { usePerfil } from "@/components/Shell";

const TIPOS: Record<string, string> = { taller: "Taller", gomeria: "Gomería", service: "Service", otro: "Otro" };

function Taller() {
  const sp = useSearchParams();
  const { puedeEditar } = usePerfil();
  const { equipos, mapaEquipos, recargar } = useCatalogos();
  const [f, setF] = useState("abierto");
  const [lista, setLista] = useState<any[] | null>(null);
  const [form, setForm] = useState<any | null>(sp.get("equipo") ? { equipo_id: sp.get("equipo"), tipo: "taller", fecha_entrada: hoyISO(), dejar: true } : null);
  const [error, setError] = useState<string | null>(null);

  async function cargar() {
    let c = createClient().from("mantenimientos").select("*").order("fecha_entrada", { ascending: false }).limit(300);
    if (f !== "todos") c = c.eq("estado", f);
    const { data } = await c;
    setLista(data ?? []);
  }
  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const sb = createClient();
    const { dejar, ...datos } = form;
    const res = await sb.from("mantenimientos").insert(limpiarVacios({ ...datos, equipo_id: Number(datos.equipo_id) }));
    if (res.error) return setError(res.error.message);
    if (dejar) await sb.from("equipos").update({ estado: "en_taller" }).eq("id", Number(datos.equipo_id));
    setForm(null);
    recargar();
    cargar();
  }

  async function cerrar(m: any) {
    const sb = createClient();
    await sb.from("mantenimientos").update({ estado: "cerrado", fecha_salida: hoyISO() }).eq("id", m.id);
    const eq = mapaEquipos.get(m.equipo_id);
    if (eq?.estado === "en_taller" && confirm(`¿${eq.tipo} ${eq.identificador} vuelve a estar operativo?`)) {
      await sb.from("equipos").update({ estado: "operativo" }).eq("id", m.equipo_id);
      recargar();
    }
    cargar();
  }

  return (
    <>
      <Cabecera
        titulo="Taller y gomería"
        subtitulo="Reparaciones, service y cubiertas"
        accion={puedeEditar && !form && (
          <button onClick={() => setForm({ tipo: "taller", fecha_entrada: hoyISO(), dejar: true })} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-marca shadow-flotante" aria-label="Registrar"><Plus /></button>
        )}
      />
      {form && (
        <form onSubmit={guardar} className="card mb-5 space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="subtitulo">Nuevo registro</h2>
            <button type="button" onClick={() => setForm(null)} aria-label="Cerrar"><X /></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo label="Equipo">
              <select required className="campo" value={form.equipo_id ?? ""} onChange={(e) => setForm({ ...form, equipo_id: e.target.value })}>
                <option value="">Elegí…</option>
                {equipos.map((e) => <option key={e.id} value={e.id}>{e.tipo} {e.identificador}</option>)}
              </select>
            </Campo>
            <Campo label="Tipo">
              <select className="campo" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
                {Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Campo>
            <Campo label="Fecha de entrada"><input type="date" className="campo" value={form.fecha_entrada} onChange={(e) => setForm({ ...form, fecha_entrada: e.target.value })} /></Campo>
            <Campo label="Taller / gomería"><input className="campo" value={form.proveedor ?? ""} onChange={(e) => setForm({ ...form, proveedor: e.target.value })} /></Campo>
            <Campo label="Km / horómetro"><input type="number" className="campo" value={form.km ?? ""} onChange={(e) => setForm({ ...form, km: e.target.value })} /></Campo>
            <Campo label="Costo (Gs.)"><input type="number" className="campo" value={form.costo_gs ?? ""} onChange={(e) => setForm({ ...form, costo_gs: e.target.value })} /></Campo>
          </div>
          <Campo label="¿Qué se hace?"><textarea required rows={2} className="campo" value={form.descripcion ?? ""} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Ej.: cambio de cubierta trasera, pérdida de aceite hidráulico…" /></Campo>
          <label className="flex items-center gap-3 font-bold">
            <input type="checkbox" className="h-5 w-5 accent-marca" checked={form.dejar} onChange={(e) => setForm({ ...form, dejar: e.target.checked })} /> El equipo queda en taller (no disponible)
          </label>
          {error && <Aviso>{error}</Aviso>}
          <button className="btn-sol w-full">Guardar</button>
        </form>
      )}
      <div className="mb-4">
        <Chips valor={f} onChange={setF} opciones={[["abierto", "En curso"], ["cerrado", "Cerrados"], ["todos", "Todos"]]} />
      </div>
      {lista === null ? (
        <Cargando />
      ) : lista.length === 0 ? (
        <Vacio icono={<Wrench />} titulo="Sin registros" texto="Registrá cada entrada a taller, service o gomería para tener el historial de cada equipo." />
      ) : (
        <div className="card divide-y divide-linea overflow-hidden">
          {lista.map((m) => {
            const e = mapaEquipos.get(m.equipo_id);
            return (
              <div key={m.id} className="flex items-start gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="font-bold">
                    {e ? <Link href={`/equipos/${e.id}`}>{e.tipo} <span className="text-marca">{e.identificador}</span></Link> : "Equipo"} · {TIPOS[m.tipo]}
                  </div>
                  <div className="text-sm">{m.descripcion}</div>
                  <div className="text-xs text-tinta-suave">
                    {[`Entró ${fechaCorta(m.fecha_entrada)}`, m.fecha_salida && `salió ${fechaCorta(m.fecha_salida)}`, m.proveedor, gs(m.costo_gs)].filter(Boolean).join(" · ")}
                  </div>
                </div>
                {m.estado === "abierto" ? (
                  puedeEditar ? <button onClick={() => cerrar(m)} className="btn-chico bg-marca-50 text-marca">Cerrar</button> : <Badge cls="bg-obra-50 text-obra-dark">En curso</Badge>
                ) : (
                  <Badge cls="bg-marca-50 text-marca">Cerrado</Badge>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function TallerPage() {
  return (
    <Suspense fallback={<Cargando />}>
      <Taller />
    </Suspense>
  );
}
