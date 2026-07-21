const FECHA_LOCALE = 'es-UY';
const TIMEZONE = 'America/Montevideo';

export function formatActividadFecha(date: Date): string {
  return new Intl.DateTimeFormat(FECHA_LOCALE, {
    timeZone: TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatActividadHora(date: Date): string {
  return new Intl.DateTimeFormat(FECHA_LOCALE, {
    timeZone: TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function buildUsuarioNombre(
  nombre: string,
  apellido: string,
): string {
  return `${nombre} ${apellido}`.trim();
}
