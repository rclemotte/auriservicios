"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Franjas, Aviso } from "@/components/ui";
import { Logo } from "@/components/Shell";

type Estado = "verificando" | "listo" | "invalido" | "hecho";

// Llega desde el correo de "Olvidé mi contraseña".
// El link trae la sesión de recuperación en el hash (#access_token=...&type=recovery)
// o, si se pidió con PKCE, un ?code=... Con cualquiera de los dos se abre la sesión
// y se deja poner una contraseña nueva.
export default function RestablecerPage() {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>("verificando");
  const [motivo, setMotivo] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [repetir, setRepetir] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    (async () => {
      const sb = createClient();
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const query = new URLSearchParams(window.location.search);
      const err = hash.get("error_description") || query.get("error_description");
      if (err) {
        setMotivo(err.includes("expired") || err.includes("invalid") ? "El enlace venció o ya se usó." : err);
        return setEstado("invalido");
      }
      const access_token = hash.get("access_token");
      const refresh_token = hash.get("refresh_token");
      const code = query.get("code");
      let ok = false;
      if (access_token && refresh_token) {
        const { error } = await sb.auth.setSession({ access_token, refresh_token });
        ok = !error;
        if (error) setMotivo(error.message);
      } else if (code) {
        const { error } = await sb.auth.exchangeCodeForSession(code);
        ok = !error;
        if (error) setMotivo("Abrí el enlace en el mismo navegador donde lo pediste, o pedí uno nuevo.");
      } else {
        // Sin token: sirve si ya hay una sesión abierta (ej. recargó la página)
        const { data } = await sb.auth.getUser();
        ok = !!data.user;
      }
      // Limpia el token de la barra de direcciones
      window.history.replaceState(null, "", "/restablecer");
      setEstado(ok ? "listo" : "invalido");
    })();
  }, []);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("La contraseña debe tener al menos 8 caracteres.");
    if (password !== repetir) return setError("Las dos contraseñas no coinciden.");
    setGuardando(true);
    const { error } = await createClient().auth.updateUser({ password });
    setGuardando(false);
    if (error) {
      return setError(
        /different from the old/i.test(error.message) ? "La contraseña nueva tiene que ser distinta de la anterior." : "No se pudo guardar: " + error.message
      );
    }
    setEstado("hecho");
    setTimeout(() => {
      router.push("/agenda");
      router.refresh();
    }, 1500);
  }

  return (
    <main className="relative flex min-h-screen flex-col bg-oscuro lg:items-center lg:justify-center">
      <Franjas className="fixed" />
      <div className="relative flex flex-1 flex-col justify-end px-6 pb-8 pt-[calc(env(safe-area-inset-top)+3rem)] text-white lg:flex-none lg:pb-6 lg:text-center">
        <div className="lg:flex lg:justify-center">
          <Logo claro />
        </div>
        <h1 className="mt-6 font-display text-[2.4rem] font-extrabold leading-[1.02] drop-shadow-sm">Nueva contraseña</h1>
      </div>
      <div className="relative rounded-t-[2.25rem] bg-white px-6 pb-[calc(env(safe-area-inset-bottom)+2rem)] pt-7 shadow-flotante lg:w-full lg:max-w-md lg:rounded-4xl lg:pb-8">
        {estado === "verificando" && <p className="text-center font-bold text-tinta-suave">Verificando el enlace…</p>}
        {estado === "invalido" && (
          <div className="space-y-4">
            <Aviso>{motivo ?? "El enlace no es válido."} Pedí uno nuevo desde la pantalla de ingreso.</Aviso>
            <Link href="/login?olvide=1" className="btn-sol w-full">Pedir un enlace nuevo</Link>
          </div>
        )}
        {estado === "hecho" && <Aviso tipo="ok">¡Listo! Tu contraseña quedó cambiada. Entrando…</Aviso>}
        {estado === "listo" && (
          <form onSubmit={guardar} className="space-y-4">
            <div>
              <label className="etiqueta">Contraseña nueva</label>
              <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="campo" placeholder="Mínimo 8 caracteres" />
            </div>
            <div>
              <label className="etiqueta">Repetila</label>
              <input type="password" required autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} className="campo" />
            </div>
            {error && <Aviso>{error}</Aviso>}
            <button disabled={guardando} className="btn-sol w-full py-4 text-lg">{guardando ? "Guardando…" : "Guardar contraseña"}</button>
          </form>
        )}
      </div>
    </main>
  );
}
