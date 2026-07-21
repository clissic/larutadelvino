import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { NotaCreditoProveedor } from '../../types/nota-credito-proveedor';
import {
  TIPO_NOTA_CREDITO_LABELS,
  formatFecha,
  formatMoneda,
  notaCreditoDetallePath,
} from '../../types/nota-credito-proveedor';
import { solicitarPdf } from '../../utils/pdf-placeholder';

const PAGE_SIZE = 10;

interface NotasCreditoTableProps {
  notas: NotaCreditoProveedor[];
  canEdit: boolean;
}

export function NotasCreditoTable({ notas, canEdit }: NotasCreditoTableProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(notas.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [notas]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const paginatedNotas = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return notas.slice(start, start + PAGE_SIZE);
  }, [notas, currentPage]);

  const rangeStart =
    notas.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, notas.length);

  if (notas.length === 0) {
    return (
      <div className="card border-0 shadow-sm app-data-table-card">
        <div className="card-body text-center text-muted py-5">
          <i className="bi bi-file-earmark-minus fs-1 d-block mb-2" />
          No hay notas de crédito registradas para este proveedor.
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
              <th>Nº bodega</th>
              <th>Fecha</th>
              <th>Tipo</th>
              <th>Ubicación</th>
              <th className="text-end">Total (c/IVA)</th>
              <th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {paginatedNotas.map((nota) => (
              <tr key={nota.id}>
                <td className="fw-medium">{nota.numero}</td>
                <td>{nota.numeroBodega ?? '—'}</td>
                <td>{formatFecha(nota.fecha)}</td>
                <td>{TIPO_NOTA_CREDITO_LABELS[nota.tipo]}</td>
                <td>{nota.ubicacionNombre ?? '—'}</td>
                <td className="text-end">{formatMoneda(nota.total)}</td>
                <td className="text-end">
                  <div className="btn-group btn-group-sm">
                    <Link
                      to={notaCreditoDetallePath(nota.tipo, nota.id)}
                      className="btn btn-outline-primary"
                    >
                      {canEdit && nota.estado === 'BORRADOR' ? 'Editar' : 'Ver'}
                    </Link>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      title="Descargar PDF"
                      onClick={() => solicitarPdf('nota-credito', nota.estado)}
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
      <div className="card-footer d-flex flex-wrap justify-content-between align-items-center gap-2">
        <small className="text-muted">
          Mostrando {rangeStart}–{rangeEnd} de {notas.length}
        </small>
        <nav aria-label="Paginación notas de crédito">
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
