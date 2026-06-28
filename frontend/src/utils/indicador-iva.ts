export type BaseIvaIndicador = 'con' | 'sin';

export const ETIQUETA_IVA_CON = 'c/IVA';
export const ETIQUETA_IVA_SIN = 's/IVA';

export function etiquetaBaseIva(base: BaseIvaIndicador): string {
  return base === 'con' ? ETIQUETA_IVA_CON : ETIQUETA_IVA_SIN;
}

/** Etiqueta de indicador o columna con base imponible explícita. */
export function indicadorLabel(
  label: string,
  base?: BaseIvaIndicador,
): string {
  if (!base) {
    return label;
  }

  return `${label} (${etiquetaBaseIva(base)})`;
}
