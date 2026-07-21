import { ConflictException } from '@nestjs/common';

export interface CreditoExcedidoPayload {
  codigo: 'CREDITO_EXCEDIDO';
  limite: number;
  saldoActual: number;
  nuevoSaldo: number;
  exceso: number;
}

export class CreditoExcedidoException extends ConflictException {
  constructor(payload: Omit<CreditoExcedidoPayload, 'codigo'>) {
    super({
      codigo: 'CREDITO_EXCEDIDO' as const,
      ...payload,
    });
  }
}
