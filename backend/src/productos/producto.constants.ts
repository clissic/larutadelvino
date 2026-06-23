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

export function volumenLitrosDePresentacion(
  presentacion: PresentacionProducto,
): number {
  return PRESENTACION_VOLUMEN_LITROS[presentacion];
}

export function buildNombreProducto(linea: string, sigla: string): string {
  return [linea.trim(), sigla.trim()].filter(Boolean).join(' ');
}
