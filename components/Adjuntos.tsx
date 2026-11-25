"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { comprimirFoto } from "@/lib/fotos";
import { usePerfil } from "@/components/Shell";

type Adj = { id: number; ruta: string; tipo: string; momento: string; url?: string };

const MOMENTOS: Record<string, string> = { pedido: "Del pedido", antes: "Antes", despues: "Después" };

// Fotos de un pedido o de una orden (bucket privado "adjuntos").
// Se comprimen en el celular antes de subir (~300 KB cada una).
export default function Adjuntos({ solicitudId, ordenId, momentos = ["pedido"] }: { solicitudId?: number; ordenId?: number; momentos?: string[] }) {
  const { puedeEditar } = usePerfil();
  const [lista, setLista] = useState<Adj[]>([]);
  const [momento, setMomento] = useState(momentos[0]);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function cargar() {
    const sb = createClient();
    let q = sb.from("adjuntos").select("*").order("id");
    q = solicitudId ? q.eq("solicitud_id", solicitudId) : q.eq("orden_id", ordenId!);
    const { data } = await q;
    const filas = (data ?? []) as Adj[];
    if (filas.length) {
      const { data: urls } = await sb.storage.from("adjuntos").createSignedUrls(filas.map((f) => f.ruta), 3600);
      filas.forEach((f, i) => (f.url = urls?.[i]?.signedUrl ?? undefined));
    }
    setLista(filas);
  }

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solicitudId, ordenId]);

  async function subir(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    setSubiendo(true);
    const sb = createClient();
    for (const f of Array.from(files)) {
      if (!f.type.startsWith("image/")) {
        setError(`${f.name} no es una foto. Solo se pueden subir fotos.`);
        continue;
      }
      let foto: Blob;
      try {
        foto = await comprimirFoto(f);
      } catch {
        setError("No se pudo procesar " + f.name);
        continue;
      }
      const carpeta = solicitudId ? `solicitudes/${solicitudId}` : `ordenes/${ordenId}`;
      const ruta = `${carpeta}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
      const up = await sb.storage.from("adjuntos").upload(ruta, foto, { contentType: "image/jpeg" });
      if (up.error) {
        setError("No se pudo subir " + f.name + ": " + up.error.message);
        continue;
      }
      await sb.from("adjuntos").insert({
        solicitud_id: solicitudId ?? null,
        orden_id: ordenId ?? null,
        ruta,
        tipo: "foto",
        momento,
      });
    }
    setSubiendo(false);
    if (input.current) input.current.value = "";
    cargar();
  }

  async function borrar(a: Adj) {
    if (!confirm("¿Borrar este archivo?")) return;
    const sb = createClient();
    await sb.storage.from("adjuntos").remove([a.ruta]);
    await sb.from("adjuntos").delete().eq("id", a.id);
    cargar();
  }

  return (
    <div className="card p-4">
      {lista.length === 0 && <p className="mb-3 text-sm text-tinta-suave">Todavía no hay fotos.</p>}
      {momentos.map((m) => {
        const items = lista.filter((a) => a.momento === m);
        if (!items.length) return null;
        return (
          <div key={m} className="mb-3">
            {momentos.length > 1 && <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-tinta-tenue">{MOMENTOS[m]}</div>}
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {items.map((a) => (
                <div key={a.id} className="group relative aspect-square overflow-hidden rounded-2xl bg-crema">
                  <a href={a.url} target="_blank" rel="noreferrer"><img src={a.url} alt="" loading="lazy" className="h-full w-full object-cover" /></a>
                  {puedeEditar && (
                    <button onClick={() => borrar(a)} className="absolute right-1 top-1 rounded-full bg-white/90 p-1.5 text-red-700" aria-label="Borrar">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
      {puedeEditar && (
        <div className="flex flex-wrap items-center gap-2">
          {momentos.length > 1 && (
            <select value={momento} onChange={(e) => setMomento(e.target.value)} className="campo w-auto py-2">
              {momentos.map((m) => <option key={m} value={m}>{MOMENTOS[m]}</option>)}
            </select>
          )}
          <label className="btn-claro cursor-pointer">
            <Camera size={18} /> {subiendo ? "Subiendo…" : "Agregar fotos"}
            <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => subir(e.target.files)} />
          </label>
        </div>
      )}
      {error && <p className="mt-2 text-sm font-bold text-red-700">{error}</p>}
    </div>
  );
}
