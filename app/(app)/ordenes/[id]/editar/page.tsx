"use client";

import { useParams } from "next/navigation";
import OrdenForm from "@/components/OrdenForm";
import { Cabecera } from "@/components/ui";

export default function EditarOrdenPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <>
      <Cabecera titulo="Editar orden" volver />
      <OrdenForm ordenId={Number(id)} />
    </>
  );
}
