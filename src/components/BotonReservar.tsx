"use client";

// Botón «Reservar» reutilizable (cabecera, hero y sección final).
// No navega a ninguna parte: avisa al diálogo de reserva para que
// se abra encima de la página, con el servicio que se le pase o
// con el que ya estuviera elegido.
import { EVENTO_ABRIR_RESERVA } from "./ReservaForm";

export default function BotonReservar({
  children,
  className,
  servicioId,
}: {
  children: React.ReactNode;
  className?: string;
  servicioId?: string;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() =>
        window.dispatchEvent(
          new CustomEvent<string | undefined>(EVENTO_ABRIR_RESERVA, { detail: servicioId }),
        )
      }
    >
      {children}
    </button>
  );
}
