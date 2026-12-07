"use client";

import { useEffect, useState } from "react";
import { createClient as createPlainClient } from "@supabase/supabase-js";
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
  const [olvide, setOlvide] = useState(false);
  const [enviado, setEnviado] = useState(false);

  useEffect(() => {
    // Si un enlace de recuperación cae acá (Site URL), lo pasamos a /restablecer con su token.
    const h = window.location.hash;
    const q = new URLSearchParams(window.location.search);
    if (/type=recovery/.test(h) || (q.get("code") && q.get("type") !== "signup")) {
      window.location.replace("/restablecer" + window.location.search + h);
      return;
    }
    if (q.get("olvide")) setOlvide(true);
  }, []);

  async function pedirEnlace(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    // Flujo "implicit": el enlace trae el token en el hash, así funciona aunque
    // se abra el correo en otro dispositivo (por ejemplo, pedido en la compu y abierto en el celular).
    const sb = createPlainClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/restablecer` });
    setCargando(false);
    if (error) {
      setError(/rate|seconds/i.test(error.message) ? "Esperá un minuto antes de pedir otro enlace." : "No se pudo enviar el correo: " + error.message);
      return;
    }
    setEnviado(true);
  }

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
        {olvide ? (
          enviado ? (
            <div className="space-y-4">
              <Aviso tipo="ok">Si {email} tiene un usuario, te llegó un correo con un enlace para poner una contraseña nueva. Revisá también la carpeta de spam.</Aviso>
              <button onClick={() => { setOlvide(false); setEnviado(false); }} className="btn-borde w-full">Volver al ingreso</button>
            </div>
          ) : (
            <form onSubmit={pedirEnlace} className="space-y-4">
              <p className="text-[15px] text-tinta-suave">Escribí tu correo y te mandamos un enlace para poner una contraseña nueva.</p>
              <div>
                <label className="etiqueta">Correo</label>
                <input type="email" required autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} className="campo" placeholder="nombre@luque.gov.py" />
              </div>
              {error && <Aviso>{error}</Aviso>}
              <button type="submit" disabled={cargando} className="btn-sol w-full py-4 text-lg">{cargando ? "Enviando…" : "Enviar enlace"}</button>
              <button type="button" onClick={() => { setOlvide(false); setError(null); }} className="w-full text-center text-sm font-bold text-marca">Volver al ingreso</button>
            </form>
          )
        ) : (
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
          <button type="button" onClick={() => { setOlvide(true); setError(null); }} className="w-full text-center text-sm font-bold text-marca">
            ¿Olvidaste tu contraseña?
          </button>
        </form>
        )}
      </div>
    </main>
  );
}
