import { NextRequest, NextResponse } from "next/server";
import {
  crearTokenSesion,
  guardarCookieSesion,
  secretoEnlacePanel,
  tokenEnlaceValido,
} from "@/lib/panelAuth";

// Entrada a la vista administradora por enlace secreto, sin
// login: la dueña guarda este enlace en su móvil y al abrirlo
// queda dentro (cookie larga) y aterriza en /panel ya sin el
// secreto en la barra de direcciones. Un enlace equivocado no
// dice nada útil: redirige al panel, que sin sesión solo explica
// que se entra desde el enlace guardado.

export async function GET(req: NextRequest) {
  const destino = new URL("/panel", req.url);
  if (!secretoEnlacePanel()) {
    return NextResponse.json(
      { error: "La vista administradora no está configurada: falta PANEL_ENLACE_SECRETO o PANEL_CLAVE." },
      { status: 503 },
    );
  }
  if (await tokenEnlaceValido(req.nextUrl.searchParams.get("t"))) {
    await guardarCookieSesion(await crearTokenSesion());
  }
  return NextResponse.redirect(destino);
}
