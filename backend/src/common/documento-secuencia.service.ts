import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  PREFIJOS_SECUENCIA,
  TIPOS_SECUENCIA,
  type TipoSecuencia,
} from './documento-secuencia.constants';

@Injectable()
export class DocumentoSecuenciaService {
  constructor(private readonly prisma: PrismaService) {}

  async siguienteNumero(
    tipo: TipoSecuencia,
    tx?: Prisma.TransactionClient,
  ): Promise<string> {
    const prefijo = PREFIJOS_SECUENCIA[tipo];
    const client = tx ?? this.prisma;

    const filas = await client.$queryRaw<{ ultimoNumero: number }[]>`
      INSERT INTO "DocumentoSecuencia" (tipo, "ultimoNumero")
      VALUES (${tipo}, 1)
      ON CONFLICT (tipo) DO UPDATE
      SET "ultimoNumero" = "DocumentoSecuencia"."ultimoNumero" + 1
      RETURNING "ultimoNumero"
    `;

    const numero = filas[0]?.ultimoNumero ?? 1;
    return `${prefijo}-${String(numero).padStart(4, '0')}`;
  }

  async inicializarDesdeDatos(): Promise<void> {
    const configs: Array<{
      tipo: TipoSecuencia;
      tabla: string;
      campo: string;
      prefijo: string;
    }> = [
      { tipo: TIPOS_SECUENCIA.VENTA, tabla: 'Venta', campo: 'numero', prefijo: 'VEN' },
      { tipo: TIPOS_SECUENCIA.COMPRA, tabla: 'Compra', campo: 'numero', prefijo: 'COM' },
      {
        tipo: TIPOS_SECUENCIA.COBRANZA,
        tabla: 'Cobranza',
        campo: 'numeroRecibo',
        prefijo: 'COB',
      },
      {
        tipo: TIPOS_SECUENCIA.PAGO_PROVEEDOR,
        tabla: 'PagoProveedor',
        campo: 'numeroRecibo',
        prefijo: 'PAG',
      },
      {
        tipo: TIPOS_SECUENCIA.TRANSFERENCIA,
        tabla: 'Transferencia',
        campo: 'numero',
        prefijo: 'TRA',
      },
      {
        tipo: TIPOS_SECUENCIA.CLIENTE,
        tabla: 'Cliente',
        campo: 'codigo',
        prefijo: 'CLI',
      },
      {
        tipo: TIPOS_SECUENCIA.PROVEEDOR,
        tabla: 'Proveedor',
        campo: 'codigo',
        prefijo: 'PROV',
      },
    ];

    for (const config of configs) {
      const max = await this.extraerMaxNumero(
        config.tabla,
        config.campo,
        config.prefijo,
      );
      if (max > 0) {
        await this.prisma.documentoSecuencia.upsert({
          where: { tipo: config.tipo },
          create: { tipo: config.tipo, ultimoNumero: max },
          update: { ultimoNumero: { set: Math.max(max, 0) } },
        });
      }
    }

    for (const tipo of ['NCE', 'NCM', 'NCML'] as const) {
      const max = await this.extraerMaxNotaCredito(tipo);
      if (max > 0) {
        await this.prisma.documentoSecuencia.upsert({
          where: { tipo },
          create: { tipo, ultimoNumero: max },
          update: { ultimoNumero: { set: max } },
        });
      }
    }
  }

  private async extraerMaxNumero(
    tabla: string,
    campo: string,
    prefijo: string,
  ): Promise<number> {
    const filas = await this.prisma.$queryRawUnsafe<
      Array<{ valor: string | null }>
    >(`SELECT MAX("${campo}") as valor FROM "${tabla}"`);

    const valor = filas[0]?.valor;
    if (!valor) {
      return 0;
    }

    const match = valor.match(new RegExp(`^${prefijo}-(\\d+)$`));
    return match ? parseInt(match[1], 10) : 0;
  }

  private async extraerMaxNotaCredito(
    prefijo: 'NCE' | 'NCM' | 'NCML',
  ): Promise<number> {
    const notas = await this.prisma.notaCreditoProveedor.findMany({
      select: { numero: true },
    });

    let max = 0;
    for (const nota of notas) {
      const match = nota.numero.match(new RegExp(`^${prefijo}-(\\d+)$`));
      if (match) {
        max = Math.max(max, parseInt(match[1], 10));
      }
    }
    return max;
  }
}
