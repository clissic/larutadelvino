import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Compra } from '../../types/compra';
import {
  ESTADO_COMPRA_BADGE,
  ESTADO_COMPRA_LABELS,
  formatFecha,
  formatMoneda,
} from '../../types/compra';

const PAGE_SIZE = 10;

interface ComprasTableProps {
  compras: Compra[];
  canEdit: boolean;
  onDelete?: (compra: Compra) => void;
}

export function ComprasTable({ compras, canEdit, onDelete }: ComprasTableProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(compras.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [compras]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const paginatedCompras = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return compras.slice(start, start + PAGE_SIZE);
  }, [compras, currentPage]);

  const rangeStart =
    compras.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, compras.length);

  if (compras.length === 0) {
    return (
      <div className="card border-0 shadow-sm app-data-table-card">
        <div className="card-body text-center text-muted py-5">
          <i className="bi bi-cart-plus fs-1 d-block mb-2" />
          No hay compras registradas.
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
              <th>Número</th>
              <th>Fecha</th>
              <th>Proveedor</th>
              <th>Ubicación</th>
              <th>Estado</th>
              <th className="text-end">Total</th>
              <th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {paginatedCompras.map((compra) => (
              <tr key={compra.id}>
                <td className="fw-medium">{compra.numero}</td>
                <td>{formatFecha(compra.fecha)}</td>
                <td>{compra.proveedorNombre}</td>
                <td>{compra.ubicacionDestinoNombre}</td>
                <td>
                  <span className={`badge ${ESTADO_COMPRA_BADGE[compra.estado]}`}>
                    {ESTADO_COMPRA_LABELS[compra.estado]}
                  </span>
                </td>
                <td className="text-end">{formatMoneda(compra.total)}</td>
                <td className="text-end">
                  {compra.estado === 'BORRADOR' && canEdit ? (
                    <div className="btn-group btn-group-sm">
                      <Link
                        to={`/compras/${compra.id}`}
                        className="btn btn-outline-primary"
                        title="Editar"
                      >
                        <i className="bi bi-pencil" />
                      </Link>
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={() => onDelete?.(compra)}
                        title="Eliminar"
                      >
                        <i className="bi bi-trash" />
                      </button>
                    </div>
                  ) : (
                    <Link
                      to={`/compras/${compra.id}`}
                      className="btn btn-sm btn-outline-secondary"
                    >
                      <i className="bi bi-eye me-1" />
                      Ver
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 ? (
        <div className="card-footer d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 py-3">
          <small className="text-muted">
            Mostrando {rangeStart}–{rangeEnd} de {compras.length} compras
          </small>
          <nav aria-label="Paginación de compras">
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
