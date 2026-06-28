export function redondearMoneda(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Total a pagar/cobrar: entero más cercano (ej. 214556,11 → 214556; 214556,68 → 214557). */
export function redondearTotalPagar(value: number): number {
  return Math.round(value);
}
