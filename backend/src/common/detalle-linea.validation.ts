import { BadRequestException } from '@nestjs/common';
import { TipoLineaDetalle } from '../generated/prisma/client';
import { isCategoriaBotellas } from '../categorias/categoria.constants';

export interface ProductoDetalleValidacion {
  id: string;
  categoriaNombre: string | null;
}

export function validateDetallesCompra(
  detalles: Array<{ productoId: string; tipoLinea?: TipoLineaDetalle }>,
  productos: ProductoDetalleValidacion[],
): void {
  const productoMap = new Map(productos.map((p) => [p.id, p]));

  for (const detalle of detalles) {
    const tipoLinea = detalle.tipoLinea ?? TipoLineaDetalle.MERCADERIA;
    const producto = productoMap.get(detalle.productoId);

    if (!producto) {
      continue;
    }

    if (tipoLinea === TipoLineaDetalle.ENVASE_RECIBIDO) {
      throw new BadRequestException(
        'Las compras no admiten líneas de envases recibidos',
      );
    }

    if (tipoLinea === TipoLineaDetalle.ENVASE_VENDIDO) {
      throw new BadRequestException(
        'Las compras no admiten líneas de envases vendidos',
      );
    }

    if (tipoLinea === TipoLineaDetalle.ENVASE_COMPRADO) {
      if (!isCategoriaBotellas(producto.categoriaNombre)) {
        throw new BadRequestException(
          'Solo productos de categoría Botellas pueden registrarse como envases comprados',
        );
      }
      continue;
    }

    if (tipoLinea === TipoLineaDetalle.ENVASE_ENTREGADO) {
      throw new BadRequestException(
        'Las devoluciones de envases se registran mediante notas de crédito',
      );
    }

    if (isCategoriaBotellas(producto.categoriaNombre)) {
      throw new BadRequestException(
        'Los productos de categoría Botellas deben registrarse en envases comprados',
      );
    }
  }
}

export function validateDetallesVenta(
  detalles: Array<{ productoId: string; tipoLinea?: TipoLineaDetalle }>,
  productos: ProductoDetalleValidacion[],
): void {
  const productoMap = new Map(productos.map((p) => [p.id, p]));

  for (const detalle of detalles) {
    const tipoLinea = detalle.tipoLinea ?? TipoLineaDetalle.MERCADERIA;
    const producto = productoMap.get(detalle.productoId);

    if (!producto) {
      continue;
    }

    if (tipoLinea === TipoLineaDetalle.ENVASE_ENTREGADO) {
      throw new BadRequestException(
        'Las ventas no admiten líneas de envases entregados',
      );
    }

    if (tipoLinea === TipoLineaDetalle.ENVASE_COMPRADO) {
      throw new BadRequestException(
        'Las ventas no admiten líneas de envases comprados',
      );
    }

    if (tipoLinea === TipoLineaDetalle.ENVASE_VENDIDO) {
      if (!isCategoriaBotellas(producto.categoriaNombre)) {
        throw new BadRequestException(
          'Solo productos de categoría Botellas pueden registrarse como envases vendidos',
        );
      }
      continue;
    }

    if (tipoLinea === TipoLineaDetalle.ENVASE_RECIBIDO) {
      if (!isCategoriaBotellas(producto.categoriaNombre)) {
        throw new BadRequestException(
          'Solo productos de categoría Botellas pueden registrarse como envases recibidos',
        );
      }
      continue;
    }

    if (isCategoriaBotellas(producto.categoriaNombre)) {
      throw new BadRequestException(
        'Los productos de categoría Botellas deben registrarse en envases vendidos o envases recibidos',
      );
    }
  }
}
