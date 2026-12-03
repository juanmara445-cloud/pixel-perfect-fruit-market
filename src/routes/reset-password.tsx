import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { accountQuery } from "@/lib/account";
import { landingFor, newPasswordError } from "@/lib/roles";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Nueva contraseña · Frutas de mi pueblo" }, { name: "robots", content: "noindex" }] }),
  component: ResetPage,
});

const field = "mt-1 w-full rounded-lg border border-border bg-background px-3 py-2";

/* Página a la que lleva el enlace del correo: aquí se escribe la contraseña nueva. */
function ResetPage() {
  const qc = useQueryClient();
  const [state, setState] = useState<"checking" | "ready" | "invalid" | "done">("checking");
  const [dest, setDest] = useState<"/admin" | "/">("/");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  /* El enlace del correo abre la sesión; sin ella, el enlace no vale o ha caducado. */
  useEffect(() => {
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (alive) setState(s => (s === "done" ? s : data.session ? "ready" : "invalid"));
    });
    return () => { alive = false; };
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const problem = newPasswordError(password, repeat);
    if (problem) return setErr(problem);
    setBusy(true); setErr("");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setBusy(false);
      return setErr(error.message.toLowerCase().includes("different")
        ? "La contraseña nueva tiene que ser distinta de la anterior."
        : "No se pudo cambiar la contraseña. Pide un enlace nuevo e inténtalo otra vez.");
    }
    setDest(landingFor(await qc.fetchQuery(accountQuery)));
    setBusy(false);
    setState("done");
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-background">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 space-y-4">
        <h1 className="font-display text-2xl">Nueva contraseña</h1>
        {state === "checking" && <p className="text-sm text-muted-foreground">Comprobando el enlace…</p>}
        {state === "invalid" && <>
          <p role="alert" className="text-sm text-destructive">Este enlace no es válido o ha caducado.</p>
          <Link to="/auth" className="btn w-full text-center">Pedir un enlace nuevo</Link>
        </>}
        {state === "ready" && <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-muted-foreground">Escribe tu contraseña nueva dos veces.</p>
          <label className="block text-sm">Contraseña nueva
            <input className={field} type="password" autoComplete="new-password" required value={password} onChange={e => setPassword(e.target.value)} />
          </label>
          <label className="block text-sm">Repite la contraseña
            <input className={field} type="password" autoComplete="new-password" required value={repeat} onChange={e => setRepeat(e.target.value)} />
          </label>
          {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
          <button type="submit" className="btn w-full" disabled={busy}>{busy ? "Un momento…" : "Guardar contraseña"}</button>
        </form>}
        {state === "done" && <>
          <p role="status" className="text-sm text-success">Tu contraseña se ha cambiado. Ya tienes la sesión iniciada.</p>
          <Link to={dest} className="btn w-full text-center">{dest === "/admin" ? "Ir al panel" : "Ir a la tienda"}</Link>
        </>}
      </div>
    </div>
  );
}
