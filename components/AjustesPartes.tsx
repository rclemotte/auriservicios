"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Cargando } from "@/components/ui";
import { usePerfil } from "@/components/Shell";

type CampoDef = { k: string; label: string; tipo?: "texto" | "select" | "tel"; opciones?: [string, string][]; ancho?: string };

// Lista editable genérica para las tablas de configuración.
// Cada fila es una tarjetita: los campos arriba y las acciones abajo.
export function Lista({
  tabla,
  campos,
  orden,
  nuevo,
  textoNuevo = "Agregar",
  vacio = "Todavía no hay nada cargado.",
}: {
  tabla: string;
  campos: CampoDef[];
  orden: string;
  nuevo: Record<string, any>;
  textoNuevo?: string;
  vacio?: string;
}) {
  const { puedeEditar } = usePerfil();
  const [filas, setFilas] = useState<any[] | null>(null);
  const [originales, setOriginales] = useState<Record<number, any>>({});
  const [borrador, setBorrador] = useState<Record<string, any>>(nuevo);
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState<number | null>(null);

  async function cargar() {
    const { data } = await createClient().from(tabla).select("*").order(orden);
    setFilas(data ?? []);
    setOriginales(Object.fromEntries((data ?? []).map((f: any) => [f.id, f])));
  }
  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function actualizar(id: number, cambios: any) {
    setError(null);
    setFilas((f) => f!.map((x) => (x.id === id ? { ...x, ...cambios } : x)));
    const { error } = await createClient().from(tabla).update(cambios).eq("id", id);
    if (error) return setError(error.message);
    setOriginales((o) => ({ ...o, [id]: { ...o[id], ...cambios } }));
    setGuardado(id);
    setTimeout(() => setGuardado((g) => (g === id ? null : g)), 1500);
  }
  async function agregar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const { error } = await createClient().from(tabla).insert(borrador);
    if (error) return setError(error.message);
    setBorrador(nuevo);
    cargar();
  }
  async function borrar(id: number) {
    if (!confirm("¿Borrar este elemento?")) return;
    const { error } = await createClient().from(tabla).delete().eq("id", id);
    if (error) setError("No se puede borrar porque ya se usó. Podés desactivarlo.");
    cargar();
  }

  if (!filas) return <Cargando filas={3} />;
  const input = (c: CampoDef, valor: any, onChange: (v: any) => void, requerido = false) =>
    c.tipo === "select" ? (
      <select disabled={!puedeEditar} className="campo" value={valor ?? ""} onChange={(e) => onChange(e.target.value)}>
        {c.opciones!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    ) : (
      <input disabled={!puedeEditar} required={requerido} type={c.tipo === "tel" ? "tel" : "text"} className="campo" placeholder={c.label} value={valor ?? ""} onChange={(e) => onChange(e.target.value)} />
    );
  const grilla = campos.length >= 3 ? "sm:grid-cols-3" : campos.length === 2 ? "sm:grid-cols-2" : "";

  return (
    <div className="space-y-4">
      {filas.length === 0 && <p className="card p-4 text-sm text-tinta-suave">{vacio}</p>}
      <div className="space-y-3">
        {filas.map((f) => {
          const cambiado = campos.some((c) => (f[c.k] ?? "") !== (originales[f.id]?.[c.k] ?? ""));
          return (
            <div key={f.id} className={`card space-y-3 p-4 ${f.activo === false ? "opacity-60" : ""}`}>
              <div className={`grid gap-3 ${grilla}`}>
                {campos.map((c) => (
                  <div key={c.k}>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-tinta-tenue">{c.label}</label>
                    {input(c, f[c.k], (v) => setFilas(filas.map((x) => (x.id === f.id ? { ...x, [c.k]: v } : x))))}
                  </div>
                ))}
              </div>
              {puedeEditar && (
                <div className="flex items-center gap-3">
                  {"activo" in f && (
                    <label className="flex items-center gap-2 text-sm font-bold">
                      <input type="checkbox" className="h-5 w-5 accent-marca" checked={f.activo} onChange={(e) => actualizar(f.id, { activo: e.target.checked })} />
                      Activo
                    </label>
                  )}
                  {guardado === f.id && <span className="flex items-center gap-1 text-sm font-bold text-marca"><Check size={16} /> Guardado</span>}
                  <div className="ml-auto flex items-center gap-2">
                    {cambiado && (
                      <button onClick={() => actualizar(f.id, Object.fromEntries(campos.map((c) => [c.k, f[c.k] === "" ? null : f[c.k]])))} className="btn-chico bg-sol text-tinta">
                        Guardar cambios
                      </button>
                    )}
                    <button onClick={() => borrar(f.id)} className="rounded-full p-2 text-red-700 hover:bg-red-50" aria-label="Borrar" title="Borrar"><Trash2 size={18} /></button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {puedeEditar && (
        <form onSubmit={agregar} className="card space-y-3 border-2 border-dashed border-linea p-4 shadow-none">
          <h3 className="font-display text-lg font-bold">{textoNuevo}</h3>
          <div className={`grid gap-3 ${grilla}`}>
            {campos.map((c, i) => <div key={c.k}>{input(c, borrador[c.k], (v) => setBorrador({ ...borrador, [c.k]: v }), i === 0)}</div>)}
          </div>
          <button className="btn-claro w-full"><Plus size={18} /> {textoNuevo}</button>
        </form>
      )}
      {error && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</p>}
    </div>
  );
}

export function Usuarios() {
  const { esAdmin } = usePerfil();
  const [filas, setFilas] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [form, setForm] = useState({ nombre: "", email: "", password: "", rol: "operador" });
  const [creando, setCreando] = useState(false);

  async function cargar() {
    const r = await fetch("/api/usuarios");
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      setError(j.error ?? "No se pudo cargar la lista de usuarios.");
      setFilas([]);
      return;
    }
    setFilas(j.usuarios);
  }
  useEffect(() => {
    if (esAdmin) cargar();
  }, [esAdmin]);

  if (!esAdmin) return <p className="card p-4 text-sm text-tinta-suave">Solo un administrador puede ver y crear usuarios.</p>;
  if (!filas) return <Cargando filas={2} />;

  async function cambiar(id: string, cambios: any) {
    setError(null);
    setFilas(filas!.map((f) => (f.id === id ? { ...f, ...cambios } : f)));
    const { error } = await createClient().from("perfiles").update(cambios).eq("id", id);
    if (error) setError(error.message);
  }
  async function patch(id: string, body: any, aviso: string) {
    setError(null);
    setOk(null);
    const r = await fetch("/api/usuarios", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, ...body }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setError(j.error ?? "No se pudo guardar.");
    setOk(aviso);
    cargar();
  }
  async function crear(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(null);
    setCreando(true);
    const r = await fetch("/api/usuarios", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
    const j = await r.json().catch(() => ({}));
    setCreando(false);
    if (!r.ok) return setError(j.error ?? "No se pudo crear el usuario.");
    setOk(`Usuario creado. ${form.nombre} ya puede entrar con ${form.email} y la contraseña que pusiste.`);
    setForm({ nombre: "", email: "", password: "", rol: "operador" });
    cargar();
  }

  return (
    <div className="space-y-3">
      <div className="card divide-y divide-linea">
        {filas.map((f) => (
          <div key={f.id} className={`space-y-2 p-4 ${f.bloqueado ? "opacity-50" : ""}`}>
            <div className="flex flex-wrap items-center gap-2">
              <input className="campo min-w-[10rem] flex-1 py-2" defaultValue={f.nombre} onBlur={(e) => e.target.value !== f.nombre && cambiar(f.id, { nombre: e.target.value })} />
              <select className="campo w-auto py-2" value={f.rol} onChange={(e) => cambiar(f.id, { rol: e.target.value })}>
                <option value="admin">Administrador</option>
                <option value="operador">Operador (carga datos)</option>
                <option value="consulta">Solo consulta</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="flex-1 text-tinta-suave">{f.email}{f.bloqueado ? " · bloqueado" : ""}</span>
              <button
                className="btn-chico bg-marca-50 text-marca"
                onClick={() => {
                  const c = prompt(`Nueva contraseña para ${f.nombre || f.email} (mínimo 8 caracteres):`);
                  if (c) patch(f.id, { password: c }, "Contraseña cambiada.");
                }}
              >
                Cambiar contraseña
              </button>
              <button className="btn-chico bg-crema text-tinta" onClick={() => patch(f.id, { bloquear: !f.bloqueado }, f.bloqueado ? "Usuario desbloqueado." : "Usuario bloqueado: ya no puede entrar.")}>
                {f.bloqueado ? "Desbloquear" : "Bloquear"}
              </button>
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={crear} className="card space-y-3 p-4">
        <h3 className="font-display text-lg font-bold">Nuevo usuario</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <input required className="campo" placeholder="Nombre y apellido" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
          <input required type="email" autoCapitalize="none" className="campo" placeholder="Correo" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input required minLength={8} className="campo" placeholder="Contraseña inicial (mín. 8)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <select className="campo" value={form.rol} onChange={(e) => setForm({ ...form, rol: e.target.value })}>
            <option value="operador">Operador (carga datos)</option>
            <option value="admin">Administrador</option>
            <option value="consulta">Solo consulta</option>
          </select>
        </div>
        <button disabled={creando} className="btn-sol w-full">{creando ? "Creando…" : "Crear usuario"}</button>
      </form>
      {error && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{error}</p>}
      {ok && <p className="rounded-2xl bg-marca-50 px-4 py-3 text-sm font-bold text-marca">{ok}</p>}
    </div>
  );
}

