"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Printer } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCatalogos } from "@/lib/catalogos";
import { fechaCorta, gs, hora, numOrden, type LineaOrden, type Orden } from "@/lib/tipos";
import { Cabecera, Cargando } from "@/components/ui";

function Linea({ label, valor, className = "" }: { label: string; valor?: React.ReactNode; className?: string }) {
  return (
    <div className={`flex items-end gap-2 ${className}`}>
      <span className="shrink-0 text-[13px]">{label}</span>
      <span className="min-h-[1.4em] flex-1 border-b border-dotted border-gray-500 text-[14px] font-bold">{valor}</span>
    </div>
  );
}

// Una hoja por vehículo, con los mismos campos del talonario en papel.
export default function ImprimirOrdenPage() {
  const { id } = useParams<{ id: string }>();
  const { mapaEquipos, mapaPersonal, listo } = useCatalogos();
  const [o, setO] = useState<Orden | null>(null);
  const [lineas, setLineas] = useState<LineaOrden[]>([]);

  useEffect(() => {
    const sb = createClient();
    sb.from("ordenes").select("*").eq("id", id).single().then(({ data }) => setO(data));
    sb.from("orden_equipos").select("*").eq("orden_id", id).order("posicion").then(({ data }) => setLineas((data as LineaOrden[]) ?? []));
  }, [id]);

  if (!o || !listo) return <Cargando />;
  const hojas = lineas.length ? lineas : [null];

  return (
    <>
      <Cabecera titulo={`Imprimir Nº ${numOrden(o)}`} subtitulo={`${hojas.length} hoja(s), una por vehículo`} volver>
        <button onClick={() => window.print()} className="btn bg-white text-tinta"><Printer size={18} /> Imprimir</button>
      </Cabecera>
      {hojas.map((l, i) => {
        const e = l?.equipo_id ? mapaEquipos.get(l.equipo_id) : null;
        const p = l?.personal_id ? mapaPersonal.get(l.personal_id) : null;
        const recorrido = l?.km_salida && l?.km_vuelta ? l.km_vuelta - l.km_salida : null;
        return (
          <div key={i} className="mx-auto mb-6 max-w-3xl break-after-page bg-white p-8 text-tinta shadow-suave print:mb-0 print:shadow-none" style={{ pageBreakAfter: "always" }}>
            <div className="flex items-start justify-between border-b-2 border-tinta pb-3">
              <div className="flex items-center gap-3">
                <img src="/icon.svg" alt="" className="h-12 w-12" />
                <div>
                  <div className="font-display text-xl font-extrabold leading-none">AuriServicios</div>
                  <div className="text-xs font-bold text-tinta-suave">Servicios Generales · Luque · uso interno</div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-display text-2xl font-extrabold">ORDEN DE TRABAJO</div>
                <div className="font-mono text-lg">Nº {numOrden(o)}{hojas.length > 1 ? `-${i + 1}` : ""}</div>
                <div className="text-xs">Serie {o.serie}</div>
              </div>
            </div>
            <div className="mt-3 flex gap-6 text-sm font-bold">
              <span>{o.tipo === "ordinario" ? "☒" : "☐"} Ordinario</span>
              <span>{o.tipo === "extraordinario" ? "☒" : "☐"} Extraordinario</span>
              {l?.nro_talonario && <span className="ml-auto">Talonario Nº {l.nro_talonario}</span>}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3">
              <Linea label="Vehículo tipo:" valor={e?.tipo} />
              <Linea label="Chapa / Nº:" valor={e?.identificador} />
              <Linea label="Marca y modelo:" valor={e?.marca_modelo} />
              <Linea label="R.A.S.P. Nº:" valor={e?.rasp} />
              <Linea label="Conductor autorizado:" valor={p?.nombre} />
              <Linea label="C.I. Nº:" valor={p?.ci} />
              <Linea label="Área asignada:" valor={o.area_asignada} className="col-span-2" />
              <Linea label="Días de la misión: desde el" valor={fechaCorta(o.fecha)} />
              <Linea label="hasta el" valor={fechaCorta(o.fecha_hasta ?? o.fecha)} />
              <Linea label="Horas de la misión: desde las" valor={hora(o.hora_desde)} />
              <Linea label="hasta las" valor={hora(o.hora_hasta)} />
              <Linea label="Km de salida:" valor={l?.km_salida} />
              <Linea label="Km de vuelta:" valor={l?.km_vuelta} />
              <Linea label="Km real recorrido:" valor={recorrido} />
              <Linea label="Consumo est. x 100 km:" valor={e?.consumo_100km ? `${e.consumo_100km} L` : ""} />
              <Linea label="Carga total (L):" valor={l?.combustible_lts} />
              <Linea label="Gs.:" valor={gs(l?.combustible_gs).replace("Gs. ", "")} />
            </div>
            <div className="mt-5">
              <div className="text-[13px] font-bold">TRABAJOS A REALIZAR</div>
              <div className="mt-1 min-h-[6rem] whitespace-pre-line border-b border-dotted border-gray-500 text-[14px] font-bold">
                {[o.trabajos, [o.barrio, o.direccion].filter(Boolean).join(" – "), o.materiales && `Materiales: ${o.materiales}`].filter(Boolean).join("\n")}
              </div>
            </div>
            <Linea label="Funcionarios que lo acompañan:" valor={o.acompanantes} className="mt-4" />
            <Linea label="Encargado en el lugar:" valor={[o.referente, o.referente_telefono].filter(Boolean).join(" · ")} className="mt-3" />
            <div className="mt-16 grid grid-cols-3 gap-6 text-center text-xs">
              <div className="border-t border-tinta pt-1">Conductor</div>
              <div className="border-t border-tinta pt-1">Supervisado por Jefatura de Combustible</div>
              <div className="border-t border-tinta pt-1">Autorizado por el Responsable del Área</div>
            </div>
            <div className="mt-4 text-xs text-tinta-suave">Fecha: {fechaCorta(o.fecha)}</div>
          </div>
        );
      })}
    </>
  );
}
