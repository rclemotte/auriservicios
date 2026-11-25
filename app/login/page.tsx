"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Franjas, Aviso } from "@/components/ui";
import { Logo } from "@/components/Shell";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function ingresar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    setCargando(false);
    if (error) {
      setError("No pudimos ingresar. Revisá el correo y la contraseña.");
      return;
    }
    router.push("/agenda");
    router.refresh();
  }

  return (
    <main className="relative flex min-h-screen flex-col bg-oscuro lg:items-center lg:justify-center">
      <Franjas className="fixed" />
      <div className="relative flex flex-1 flex-col justify-end px-6 pb-8 pt-[calc(env(safe-area-inset-top)+3rem)] text-white lg:flex-none lg:pb-6 lg:text-center">
        <div className="lg:flex lg:justify-center">
          <Logo claro />
        </div>
        <h1 className="mt-6 font-display text-[2.4rem] font-extrabold leading-[1.02] drop-shadow-sm">Pedidos y órdenes de trabajo</h1>
        <p className="mt-2 max-w-sm text-[16px] font-semibold text-white/90 lg:mx-auto">
          Solicitudes, maquinarias, choferes y la agenda del día, en un solo lugar.
        </p>
      </div>
      <div className="relative rounded-t-[2.25rem] bg-white px-6 pb-[calc(env(safe-area-inset-bottom)+2rem)] pt-7 shadow-flotante lg:w-full lg:max-w-md lg:rounded-4xl lg:pb-8">
        <form onSubmit={ingresar} className="space-y-4">
          <div>
            <label className="etiqueta">Correo</label>
            <input type="email" required autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} className="campo" placeholder="nombre@luque.gov.py" />
          </div>
          <div>
            <label className="etiqueta">Contraseña</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="campo" placeholder="••••••••" />
          </div>
          {error && <Aviso>{error}</Aviso>}
          <button type="submit" disabled={cargando} className="btn-sol w-full py-4 text-lg">
            {cargando ? "Ingresando…" : "Ingresar"}
          </button>
        </form>
      </div>
    </main>
  );
}
