/**
 * Utilidades de fecha calendario (sin desfase por zona horaria).
 *
 * Los campos `@db.Date` del backend suelen llegar como `YYYY-MM-DD` o
 * `YYYY-MM-DDT00:00:00.000Z`. Parsearlos con `new Date(iso)` y formatearlos
 * en hora local (p. ej. Argentina UTC-3) muestra el día anterior.
 */

/** Fecha de hoy en el calendario local del usuario (`YYYY-MM-DD`). */
export function todayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formatea una fecha de calendario (`YYYY-MM-DD` o ISO a medianoche UTC)
 * mostrando el día que el usuario registró, sin corrimiento de zona horaria.
 */
export function formatFecha(value: string): string {
  const dateOnly = extractDateOnly(value);
  if (dateOnly) {
    const [year, month, day] = dateOnly.split('-').map(Number);
    return new Intl.DateTimeFormat('es-AR').format(
      new Date(year, month - 1, day),
    );
  }

  return new Intl.DateTimeFormat('es-AR').format(new Date(value));
}

/** Fecha y hora en zona local (para timestamps con hora real). */
export function formatFechaHora(value: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

function extractDateOnly(value: string): string | null {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value);
  if (!match) {
    return null;
  }

  // Solo tratar como fecha calendario si es date-only o medianoche UTC.
  if (
    value.length === 10 ||
    /T00:00:00(?:\.000)?Z$/i.test(value) ||
    /T00:00:00(?:\.000)?(?:\+00:00)?$/i.test(value)
  ) {
    return match[1];
  }

  return null;
}
