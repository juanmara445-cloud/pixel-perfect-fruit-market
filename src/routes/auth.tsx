import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { accountQuery } from "@/lib/account";
import { landingFor } from "@/lib/roles";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Iniciar sesión · Frutas de mi pueblo" }, { name: "robots", content: "noindex" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const account = useQuery(accountQuery).data;
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  /* Con la sesión iniciada: el administrador va a su panel y el cliente a la tienda. */
  useEffect(() => {
    if (account) void navigate({ to: landingFor(account), replace: true });
  }, [account, navigate]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) { setBusy(false); return setMsg({ text: "Correo o contraseña incorrectos.", ok: false }); }
      await qc.fetchQuery(accountQuery);
      setBusy(false);
    } else {
      const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + "/auth" } });
      setBusy(false);
      if (error) return setMsg({ text: error.message.includes("Password") ? "La contraseña debe tener al menos 6 caracteres." : "No se pudo crear la cuenta.", ok: false });
      setMsg({ text: "Te hemos enviado un correo. Ábrelo y pulsa el enlace para confirmar la cuenta; después entra aquí.", ok: true });
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-background">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 space-y-4">
        <h1 className="font-display text-2xl">{mode === "in" ? "Iniciar sesión" : "Crear cuenta"}</h1>
        <p className="text-sm text-muted-foreground">Entra con tu correo. Si eres cliente, verás la tienda; si eres el administrador, irás a tu panel para gestionar productos, fotos, precios y ofertas.</p>
        <label className="block text-sm">Correo electrónico
          <input className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
        </label>
        <label className="block text-sm">Contraseña
          <input className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2" type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={6} value={password} onChange={e => setPassword(e.target.value)} />
        </label>
        {msg && <p role="status" className={`text-sm ${msg.ok ? "text-success" : "text-destructive"}`}>{msg.text}</p>}
        <button type="submit" className="btn w-full" disabled={busy}>{busy ? "Un momento…" : mode === "in" ? "Entrar" : "Crear cuenta"}</button>
        <div className="flex flex-wrap justify-between gap-3">
          <button type="button" className="text-sm underline text-muted-foreground" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>
            {mode === "in" ? "¿No tienes cuenta? Créala" : "Ya tengo cuenta: entrar"}
          </button>
          <Link to="/" className="text-sm underline text-muted-foreground">Volver a la tienda</Link>
        </div>
      </form>
    </div>
  );
}
