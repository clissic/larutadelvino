export type TipoLineaDetalle =
  | 'MERCADERIA'
  | 'ENVASE_COMPRADO'
  | 'ENVASE_VENDIDO'
  | 'ENVASE_ENTREGADO'
  | 'ENVASE_RECIBIDO';

export const CATEGORIA_BOTELLAS = 'Botellas';

export function isCategoriaBotellas(nombre: string | null | undefined): boolean {
  return nombre === CATEGORIA_BOTELLAS;
}
