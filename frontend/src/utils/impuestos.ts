import { redondearMoneda } from './moneda';

export function getImpuestosIva(): number {
  const value = import.meta.env.VITE_IMPUESTOS_IVA;

  if (value === undefined || value === '') {
    return 22;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : 22;
}

export function factorIva(ivaPorcentaje: number): number {
  return 1 + ivaPorcentaje / 100;
}

export function precioSinIva(
  precioConIva: number,
  ivaPorcentaje: number,
): number {
  const factor = factorIva(ivaPorcentaje);

  if (factor <= 0) {
    return redondearMoneda(precioConIva);
  }

  return redondearMoneda(precioConIva / factor);
}

export function subtotalLineaNeto(
  cantidad: number,
  precioUnitarioConIva: number,
  ivaPorcentaje: number,
): number {
  const unitario = precioSinIva(precioUnitarioConIva, ivaPorcentaje);

  return redondearMoneda(unitario * cantidad);
}

export function calcularMontoIva(
  subtotalNeto: number,
  ivaPorcentaje: number,
): number {
  const tasa = ivaPorcentaje / 100;

  if (tasa <= 0 || subtotalNeto <= 0) {
    return 0;
  }

  return redondearMoneda(subtotalNeto * tasa);
}

export function totalConIvaDesdeNeto(
  subtotalNeto: number,
  ivaPorcentaje: number,
): number {
  if (subtotalNeto <= 0) {
    return 0;
  }

  return redondearMoneda(subtotalNeto * factorIva(ivaPorcentaje));
}
