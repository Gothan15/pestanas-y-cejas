import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

// Vista administradora (/panel) SIN pantalla de login: se entra
// solo desde el enlace secreto guardado en el móvil de la dueña,
// /api/panel/entrar?t=<secreto>. El secreto es la variable
// PANEL_ENLACE_SECRETO si está puesta (recomendado: una cadena
// larga y aleatoria, distinta de cualquier clave humana) y, si
// no, la PANEL_CLAVE de siempre, para no dejarla fuera al
// desplegar. Al entrar se entrega una cookie httpOnly larga con
// un JWT firmado con una clave derivada de PANEL_CLAVE: cambiar
// PANEL_CLAVE invalida las sesiones abiertas, y cambiar el
// secreto invalida el enlace anterior.

export const COOKIE_PANEL = "panel_sesion";
const DURACION_SESION = "180d";

/** La clave del panel, o null si el panel no está configurado. */
export function clavePanel(): string | null {
  const clave = process.env.PANEL_CLAVE;
  return clave && clave.length > 0 ? clave : null;
}

async function claveFirma(): Promise<Uint8Array> {
  const clave = clavePanel();
  if (!clave) throw new Error("PANEL_CLAVE no está configurada");
  // Derivamos una clave de firma distinta de la clave de acceso
  // en sí, para no usar la misma cadena con dos fines.
  const datos = new TextEncoder().encode(`pestanas-panel:${clave}`);
  const hash = await crypto.subtle.digest("SHA-256", datos);
  return new Uint8Array(hash);
}

/** Crea el token de sesión (válido 180 días: su móvil, sin login). */
export async function crearTokenSesion(): Promise<string> {
  return new SignJWT({ panel: true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(DURACION_SESION)
    .sign(await claveFirma());
}

/** ¿El token de sesión es válido y sigue vigente? */
export async function tokenSesionValido(token: string | undefined): Promise<boolean> {
  if (!token || !clavePanel()) return false;
  try {
    const { payload } = await jwtVerify(token, await claveFirma(), {
      algorithms: ["HS256"],
    });
    return payload.panel === true;
  } catch {
    return false;
  }
}

/** ¿La petición actual trae una sesión de panel válida? */
export async function haySesionPanel(): Promise<boolean> {
  const store = await cookies();
  return tokenSesionValido(store.get(COOKIE_PANEL)?.value);
}

/** Guarda la cookie de sesión en la respuesta (login correcto). */
export async function guardarCookieSesion(token: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_PANEL, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 180 * 24 * 60 * 60,
  });
}

/** Borra la cookie de sesión (salir del panel). */
export async function borrarCookieSesion(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_PANEL);
}

/** El secreto del enlace de entrada, o null si no hay ninguno. */
export function secretoEnlacePanel(): string | null {
  const secreto = process.env.PANEL_ENLACE_SECRETO;
  if (secreto && secreto.length > 0) return secreto;
  return clavePanel();
}

/**
 * ¿El token del enlace secreto es el correcto? Comparación en
 * tiempo constante sobre los hashes, para no filtrar el secreto
 * por cuánto tarda en fallar.
 */
export async function tokenEnlaceValido(token: string | null): Promise<boolean> {
  const secreto = secretoEnlacePanel();
  if (!token || !secreto) return false;
  const cod = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", cod.encode(token)),
    crypto.subtle.digest("SHA-256", cod.encode(secreto)),
  ]);
  const va = new Uint8Array(a);
  const vb = new Uint8Array(b);
  let dif = 0;
  for (let i = 0; i < va.length; i++) dif |= va[i] ^ vb[i];
  return dif === 0;
}
