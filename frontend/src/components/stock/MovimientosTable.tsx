import { formatFechaHora } from '../../utils/fecha';
import { useEffect, useMemo, useState } from 'react';
import type { MovimientoStockItem } from '../../types/stock';
import { formatCantidad, labelTipoMovimiento } from '../../types/stock';

const PAGE_SIZE = 10;

interface MovimientosTableProps {
  movimientos: MovimientoStockItem[];
  canEdit?: boolean;
  onEdit?: (movimiento: MovimientoStockItem) => void;
  onDelete?: (movimiento: MovimientoStockItem) => void;
  deletingId?: string | null;
}

export function MovimientosTable({
  movimientos,
  canEdit = false,
  onEdit,
  onDelete,
  deletingId = null,
}: MovimientosTableProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const showActions = canEdit && (onEdit || onDelete);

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
          No hay movimientos registrados.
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
              <th>Tipo</th>
              <th>Cliente/Proveedor</th>
              <th>Producto</th>
              <th>Ubicación</th>
              <th className="text-end">Cantidad</th>
              <th>Motivo</th>
              {showActions ? <th className="text-end">Acciones</th> : null}
            </tr>
          </thead>
          <tbody>
            {paginatedMovimientos.map((mov) => (
              <tr key={mov.id}>
                <td>{formatFechaHora(mov.fecha)}</td>
                <td>
                  <span className="badge text-bg-secondary">
                    {labelTipoMovimiento(mov.tipo)}
                  </span>
                </td>
                <td>
                  {mov.contraparteNombre ? (
                    <>
                      <div>{mov.contraparteNombre}</div>
                      {mov.contraparteDetalle ? (
                        <small className="text-muted">{mov.contraparteDetalle}</small>
                      ) : null}
                    </>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td>
                  <div>{mov.productoNombre}</div>
                  <small className="text-muted">{mov.productoCodigo}</small>
                </td>
                <td>{mov.ubicacionNombre}</td>
                <td className="text-end">
                  <span
                    className={`stock-cantidad-value ${mov.cantidad < 0 ? 'text-danger' : 'text-success'}`}
                  >
                    {mov.cantidad > 0 ? '+' : ''}
                    {formatCantidad(mov.cantidad)}
                  </span>
                </td>
                <td className="text-muted small">{mov.motivo ?? '—'}</td>
                {showActions ? (
                  <td className="text-end">
                    {mov.esEditable ? (
                      <div className="btn-group btn-group-sm">
                        {onEdit ? (
                          <button
                            type="button"
                            className="btn btn-outline-primary"
                            title="Modificar"
                            onClick={() => onEdit(mov)}
                            disabled={deletingId === mov.id}
                          >
                            <i className="bi bi-pencil" />
                          </button>
                        ) : null}
                        {onDelete ? (
                          <button
                            type="button"
                            className="btn btn-outline-danger"
                            title="Eliminar"
                            onClick={() => onDelete(mov)}
                            disabled={deletingId === mov.id}
                          >
                            {deletingId === mov.id ? (
                              <span
                                className="spinner-border spinner-border-sm"
                                role="status"
                                aria-hidden="true"
                              />
                            ) : (
                              <i className="bi bi-trash" />
                            )}
                          </button>
                        ) : null}
                      </div>
                    ) : (
                      <span className="text-muted small">—</span>
                    )}
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 ? (
        <div className="card-footer d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 py-3">
          <small className="text-muted">
            Mostrando {rangeStart}–{rangeEnd} de {movimientos.length} movimientos
          </small>
          <nav aria-label="Paginación de movimientos">
            <ul className="pagination pagination-sm mb-0">
              <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                <button
                  type="button"
                  className="page-link"
                  onClick={() => setCurrentPage((page) => page - 1)}
                  disabled={currentPage === 1}
                  aria-label="Página anterior"
                >
                  <i className="bi bi-chevron-left" />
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
                      aria-current={page === currentPage ? 'page' : undefined}
                    >
                      {page}
                    </button>
                  </li>
                ),
              )}
              <li
                className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}
              >
                <button
                  type="button"
                  className="page-link"
                  onClick={() => setCurrentPage((page) => page + 1)}
                  disabled={currentPage === totalPages}
                  aria-label="Página siguiente"
                >
                  <i className="bi bi-chevron-right" />
                </button>
              </li>
            </ul>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
