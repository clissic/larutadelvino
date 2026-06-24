import { PresentacionProducto } from '../generated/prisma/client';

export const PRESENTACION_VOLUMEN_LITROS: Record<PresentacionProducto, number> =
  {
    BOT_750ML: 0.75,
    BOT_1L: 1,
    BOT_1_5L: 1.5,
    BOT_2L: 2,
    PET_3L: 3,
    BIB_5L: 5,
    BIB_10L: 10,
    TETRA_1L: 1,
  };

export const PRESENTACION_LABELS: Record<PresentacionProducto, string> = {
  BOT_750ML: 'Bot. 750ml',
  BOT_1L: 'Bot. 1L',
  BOT_1_5L: 'Bot. 1.5L',
  BOT_2L: 'Bot. 2L',
  PET_3L: 'PET 3L',
  BIB_5L: 'BIB 5L',
  BIB_10L: 'BIB 10L',
  TETRA_1L: 'Tetra 1L',
};

export function labelPresentacionProducto(
  presentacion: PresentacionProducto,
): string {
  return PRESENTACION_LABELS[presentacion];
}

export function volumenLitrosDePresentacion(
  presentacion: PresentacionProducto,
): number {
  return PRESENTACION_VOLUMEN_LITROS[presentacion];
}

export function buildNombreProducto(
  linea: string,
  descripcion: string | null | undefined,
  presentacion: PresentacionProducto,
): string {
  return [
    linea.trim(),
    descripcion?.trim(),
    labelPresentacionProducto(presentacion),
  ]
    .filter(Boolean)
    .join(' ');
}
