"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Cabecera } from "@/components/ui";

// Pantalla de diagnóstico: muestra qué ve la app de la sesión y de la base.
export default function DiagnosticoPage() {
  const [filas, setFilas] = useState<[string, string][]>([]);

  useEffect(() => {
    (async () => {
      const sb = createClient();
      const r: [string, string][] = [];
      const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
      r.push(["URL de Supabase", process.env.NEXT_PUBLIC_SUPABASE_URL ?? "(vacía)"]);
      r.push(["Tipo de clave", key.startsWith("sb_secret") ? "⚠️ SECRETA: no debe ir en NEXT_PUBLIC_SUPABASE_ANON_KEY" : key.startsWith("sb_publishable") ? "publishable (nueva)" : key.startsWith("eyJ") ? "anon (JWT)" : "desconocida"]);
      const { data: u, error: eu } = await sb.auth.getUser();
      r.push(["Usuario", eu ? "ERROR: " + eu.message : `${u.user?.email} · ${u.user?.id}`]);
      const p = await sb.from("perfiles").select("id, nombre, rol").eq("id", u.user?.id ?? "");
      r.push(["Mi perfil", p.error ? `ERROR ${p.status}: ${p.error.code} ${p.error.message} ${p.error.hint ?? ""}` : JSON.stringify(p.data)]);
      const t = await sb.from("perfiles").select("id", { count: "exact", head: true });
      r.push(["Perfiles visibles", t.error ? `ERROR ${t.status}: ${t.error.message}` : String(t.count)]);
      const e = await sb.from("equipos").select("id", { count: "exact", head: true });
      r.push(["Equipos visibles", e.error ? `ERROR ${e.status}: ${e.error.message}` : String(e.count)]);
      setFilas(r);
    })();
  }, []);

  return (
    <>
      <Cabecera titulo="Diagnóstico" subtitulo="Mandá una captura de esta pantalla" />
      <div className="card divide-y divide-linea">
        {filas.length === 0 && <p className="p-4">Revisando…</p>}
        {filas.map(([k, v]) => (
          <div key={k} className="p-4">
            <div className="text-xs font-bold uppercase text-tinta-tenue">{k}</div>
            <div className="break-all font-mono text-sm">{v}</div>
          </div>
        ))}
      </div>
    </>
  );
}
