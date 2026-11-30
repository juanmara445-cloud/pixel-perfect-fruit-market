import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Acceso privado · Frutas de mi pueblo" }, { name: "robots", content: "noindex" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setMsg({ text: "Correo o contraseña incorrectos.", ok: false });
      navigate({ to: "/admin" });
    } else {
      const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + "/admin" } });
      setBusy(false);
      if (error) return setMsg({ text: error.message.includes("Password") ? "La contraseña debe tener al menos 6 caracteres." : "No se pudo crear la cuenta.", ok: false });
      setMsg({ text: "Te hemos enviado un correo. Ábrelo y pulsa el enlace para confirmar la cuenta; después entra aquí.", ok: true });
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-background">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 space-y-4">
        <h1 className="font-display text-2xl">{mode === "in" ? "Acceso privado" : "Crear cuenta del dueño"}</h1>
        <p className="text-sm text-muted-foreground">Panel para cambiar productos, fotos, precios y ofertas.</p>
        <label className="block text-sm">Correo electrónico
          <input className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
        </label>
        <label className="block text-sm">Contraseña
          <input className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2" type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={6} value={password} onChange={e => setPassword(e.target.value)} />
        </label>
        {msg && <p role="status" className={`text-sm ${msg.ok ? "text-success" : "text-destructive"}`}>{msg.text}</p>}
        <button type="submit" className="btn w-full" disabled={busy}>{busy ? "Un momento…" : mode === "in" ? "Entrar" : "Crear cuenta"}</button>
        <button type="button" className="text-sm underline text-muted-foreground" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>
          {mode === "in" ? "¿Primera vez? Crear la cuenta" : "Ya tengo cuenta: entrar"}
        </button>
      </form>
    </div>
  );
}
