import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Venta } from '../../types/venta';
import {
  ESTADO_VENTA_BADGE,
  ESTADO_VENTA_LABELS,
  formatFecha,
  formatMoneda,
  labelFormaPago,
  labelMedioPago,
} from '../../types/venta';
import { solicitarPdf } from '../../utils/pdf-placeholder';

const PAGE_SIZE = 10;

interface VentasTableProps {
  ventas: Venta[];
  canEdit: boolean;
  onAnular?: (venta: Venta) => void;
  anulandoId?: string | null;
}

export function VentasTable({
  ventas,
  canEdit,
  onAnular,
  anulandoId,
}: VentasTableProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(ventas.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [ventas]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const paginatedVentas = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return ventas.slice(start, start + PAGE_SIZE);
  }, [ventas, currentPage]);

  const rangeStart =
    ventas.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, ventas.length);

  if (ventas.length === 0) {
    return (
      <div className="card border-0 shadow-sm app-data-table-card">
        <div className="card-body text-center text-muted py-5">
          <i className="bi bi-receipt fs-1 d-block mb-2" />
          No hay ventas registradas.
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
              <th>Cliente</th>
              <th>Nombre comercial</th>
              <th>Forma de pago</th>
              <th>Estado</th>
              <th className="text-end">Total</th>
              <th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {paginatedVentas.map((venta) => (
              <tr key={venta.id}>
                <td className="fw-medium">{venta.numero}</td>
                <td>{formatFecha(venta.fecha)}</td>
                <td>{venta.clienteNombre}</td>
                <td>{venta.clienteNombreComercial ?? '—'}</td>
                <td>
                  {labelFormaPago(venta.formaPago)}
                  {venta.medioPago ? (
                    <small className="d-block text-muted">
                      {labelMedioPago(venta.medioPago)}
                    </small>
                  ) : null}
                </td>
                <td>
                  <span className={`badge ${ESTADO_VENTA_BADGE[venta.estado]}`}>
                    {ESTADO_VENTA_LABELS[venta.estado]}
                  </span>
                </td>
                <td className="text-end">{formatMoneda(venta.total)}</td>
                <td className="text-end">
                  <div className="btn-group btn-group-sm">
                    {venta.estado === 'BORRADOR' && canEdit ? (
                      <Link
                        to={`/ventas/${venta.id}`}
                        className="btn btn-outline-primary"
                        title="Editar"
                      >
                        <i className="bi bi-pencil" />
                      </Link>
                    ) : (
                      <Link
                        to={`/ventas/${venta.id}`}
                        className="btn btn-outline-secondary"
                        title="Ver"
                      >
                        <i className="bi bi-eye" />
                      </Link>
                    )}
                    {venta.estado === 'CONFIRMADA' && canEdit && onAnular ? (
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        title="Anular"
                        disabled={anulandoId === venta.id}
                        onClick={() => onAnular(venta)}
                      >
                        {anulandoId === venta.id ? (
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
                        solicitarPdf('venta', ESTADO_VENTA_LABELS[venta.estado])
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
            Mostrando {rangeStart}–{rangeEnd} de {ventas.length} ventas
          </small>
          <nav aria-label="Paginación de ventas">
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
