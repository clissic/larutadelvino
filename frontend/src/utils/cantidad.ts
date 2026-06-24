/** Normaliza un valor de input a cantidad entera (solo dígitos). */
export function sanitizeCantidadEntera(value: string): string {
  const digits = value.replace(/\D/g, '');
  return digits;
}

/** Normaliza cantidad entera permitiendo signo negativo (ajustes de stock). */
export function sanitizeCantidadEnteraSigned(value: string): string {
  if (value === '-') {
    return '-';
  }

  const negative = value.startsWith('-');
  const digits = value.replace(/\D/g, '');
  return negative ? `-${digits}` : digits;
}

export function parseCantidadEntera(value: string): number {
  return Number.parseInt(value, 10) || 0;
}
