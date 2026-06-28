import { useEffect, useMemo, useState } from 'react';
import type { MovimientoCreditoProveedor } from '../../types/nota-credito-proveedor';
import {
  TIPO_MOVIMIENTO_CREDITO_LABELS,
  TIPO_NOTA_CREDITO_LABELS,
  formatFecha,
  formatMoneda,
} from '../../types/nota-credito-proveedor';

const PAGE_SIZE = 10;

interface MovimientosCreditoTableProps {
  movimientos: MovimientoCreditoProveedor[];
}

function labelTipoOrigen(movimiento: MovimientoCreditoProveedor): string {
  if (movimiento.tipo === 'APLICACION_COMPRA') {
    return TIPO_MOVIMIENTO_CREDITO_LABELS.APLICACION_COMPRA;
  }

  return movimiento.notaCreditoTipo
    ? TIPO_NOTA_CREDITO_LABELS[movimiento.notaCreditoTipo]
    : TIPO_MOVIMIENTO_CREDITO_LABELS.NOTA_CREDITO;
}

export function MovimientosCreditoTable({
  movimientos,
}: MovimientosCreditoTableProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(movimientos.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [movimientos]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const paginatedMovimientos = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return movimientos.slice(start, start + PAGE_SIZE);
  }, [movimientos, currentPage]);

  const rangeStart =
    movimientos.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, movimientos.length);

  if (movimientos.length === 0) {
    return (
      <div className="card border-0 shadow-sm app-data-table-card">
        <div className="card-body text-center text-muted py-5">
          <i className="bi bi-arrow-left-right fs-1 d-block mb-2" />
          No hay movimientos de crédito para este proveedor.
        </div>
      </div>
    );
  }

  return (
    <div className="card border-0 shadow-sm app-data-table-card">
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Concepto</th>
              <th>Nº bodega</th>
              <th>Tipo origen</th>
              <th className="text-end">Monto (s/IVA)</th>
              <th className="text-end">Saldo (s/IVA)</th>
            </tr>
          </thead>
          <tbody>
            {paginatedMovimientos.map((movimiento) => (
              <tr key={`${movimiento.tipo}-${movimiento.id}`}>
                <td>{formatFecha(movimiento.fecha)}</td>
                <td className="fw-medium">{movimiento.concepto}</td>
                <td>{movimiento.numeroBodega ?? '—'}</td>
                <td>{labelTipoOrigen(movimiento)}</td>
                <td
                  className={`text-end fw-medium ${movimiento.monto >= 0 ? 'text-success' : 'text-danger'}`}
                >
                  {movimiento.monto >= 0 ? '+' : '−'}
                  {formatMoneda(Math.abs(movimiento.monto))}
                </td>
                <td className="text-end">{formatMoneda(movimiento.saldo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card-footer d-flex flex-wrap justify-content-between align-items-center gap-2">
        <small className="text-muted">
          Mostrando {rangeStart}–{rangeEnd} de {movimientos.length}
        </small>
        <nav aria-label="Paginación movimientos de crédito">
          <ul className="pagination pagination-sm mb-0">
            <li className={`page-item ${currentPage <= 1 ? 'disabled' : ''}`}>
              <button
                type="button"
                className="page-link"
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={currentPage <= 1}
              >
                Anterior
              </button>
            </li>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (page) => (
                <li
                  key={page}
                  className={`page-item ${page === currentPage ? 'active' : ''}`}
                >
                  <button
                    type="button"
                    className="page-link"
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                </li>
              ),
            )}
            <li
              className={`page-item ${currentPage >= totalPages ? 'disabled' : ''}`}
            >
              <button
                type="button"
                className="page-link"
                onClick={() =>
                  setCurrentPage((page) => Math.min(totalPages, page + 1))
                }
                disabled={currentPage >= totalPages}
              >
                Siguiente
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  );
}
