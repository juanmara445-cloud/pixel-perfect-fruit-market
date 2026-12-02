/* Quién ha iniciado sesión y a dónde va al entrar: el administrador a su panel, el cliente a la tienda. */
export type Account = { email: string; admin: boolean } | null;

export function landingFor(account: Account): "/admin" | "/" {
  return account?.admin ? "/admin" : "/";
}
