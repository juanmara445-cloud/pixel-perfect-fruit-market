/* Quién ha iniciado sesión y a dónde va al entrar: el administrador a su panel, el cliente a la tienda. */
export type Account = { email: string; admin: boolean } | null;

export function landingFor(account: Account): "/admin" | "/" {
  return account?.admin ? "/admin" : "/";
}

/* Regla de la contraseña nueva: al menos 6 caracteres y escrita igual las dos veces. */
export function newPasswordError(password: string, repeat: string): string | null {
  if (password.length < 6) return "La contraseña debe tener al menos 6 caracteres.";
  if (password !== repeat) return "Las dos contraseñas no coinciden.";
  return null;
}
