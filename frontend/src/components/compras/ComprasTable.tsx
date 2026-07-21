import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Compra } from '../../types/compra';
import {
  ESTADO_COMPRA_BADGE,
  ESTADO_COMPRA_LABELS,
  formatFecha,
  formatMoneda,
} from '../../types/compra';
import { solicitarPdf } from '../../utils/pdf-placeholder';

const PAGE_SIZE = 10;

interface ComprasTableProps {
  compras: Compra[];
  canEdit: boolean;
  onDelete?: (compra: Compra) => void;
  onAnular?: (compra: Compra) => void;
  anulandoId?: string | null;
}

export function ComprasTable({
  compras,
  canEdit,
  onDelete,
  onAnular,
  anulandoId,
}: ComprasTableProps) {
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
                  <div className="d-flex flex-wrap gap-1">
                    <span className={`badge ${ESTADO_COMPRA_BADGE[compra.estado]}`}>
                      {ESTADO_COMPRA_LABELS[compra.estado]}
                    </span>
                    {compra.esHistorica ? (
                      <span className="badge text-bg-info">Histórica</span>
                    ) : null}
                  </div>
                </td>
                <td className="text-end">{formatMoneda(compra.total)}</td>
                <td className="text-end">
                  <div className="btn-group btn-group-sm">
                    {compra.estado === 'BORRADOR' && canEdit ? (
                      <>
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
                      </>
                    ) : (
                      <Link
                        to={`/compras/${compra.id}`}
                        className="btn btn-outline-secondary"
                        title="Ver"
                      >
                        <i className="bi bi-eye" />
                      </Link>
                    )}
                    {compra.estado === 'RECIBIDA' && canEdit && onAnular ? (
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        title="Anular"
                        disabled={anulandoId === compra.id}
                        onClick={() => onAnular(compra)}
                      >
                        {anulandoId === compra.id ? (
                          <span
                            className="spinner-border spinner-border-sm"
                            role="status"
                            aria-hidden="true"
                          />
                        ) : (
                          <i className="bi bi-x-circle" />
                        )}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      title="Descargar PDF"
                      onClick={() =>
                        solicitarPdf('compra', ESTADO_COMPRA_LABELS[compra.estado])
                      }
                    >
                      <i className="bi bi-file-earmark-pdf" />
                    </button>
                  </div>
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
