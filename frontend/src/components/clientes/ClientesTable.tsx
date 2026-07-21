import { useEffect, useMemo, useState } from 'react';
import type { Cliente } from '../../services/clientes.service';
import { formatMoneda } from '../../types/cliente';

const PAGE_SIZE = 10;

interface ClientesTableProps {
  clientes: Cliente[];
  canEdit: boolean;
  onEdit: (cliente: Cliente) => void;
  onDelete: (cliente: Cliente) => void;
}

export function ClientesTable({
  clientes,
  canEdit,
  onEdit,
  onDelete,
}: ClientesTableProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(clientes.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [clientes]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const paginatedClientes = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return clientes.slice(start, start + PAGE_SIZE);
  }, [clientes, currentPage]);

  const rangeStart =
    clientes.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, clientes.length);

  if (clientes.length === 0) {
    return (
      <div className="card border-0 shadow-sm app-data-table-card">
        <div className="card-body text-center text-muted py-5">
          <i className="bi bi-people fs-1 d-block mb-2" />
          No hay clientes cargados.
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
              <th>Código</th>
              <th>Razón social</th>
              <th>Nombre comercial</th>
              <th>RUT</th>
              <th>Teléfono</th>
              <th>Email</th>
              <th className="text-end">Límite crédito</th>
              <th className="text-end">Saldo CC</th>
              {canEdit ? <th className="text-end">Acciones</th> : null}
            </tr>
          </thead>
          <tbody>
            {paginatedClientes.map((cliente) => (
              <tr key={cliente.id}>
                <td className="fw-medium">{cliente.codigo}</td>
                <td>{cliente.razonSocial}</td>
                <td>{cliente.nombreComercial ?? '—'}</td>
                <td>{cliente.rut ?? '—'}</td>
                <td>{cliente.telefono ?? '—'}</td>
                <td>{cliente.email ?? '—'}</td>
                <td className="text-end">
                  {formatMoneda(cliente.limiteCredito)}
                </td>
                <td className="text-end">
                  <span
                    className={
                      cliente.limiteCredito !== null &&
                      cliente.saldoCuentaCorriente > cliente.limiteCredito
                        ? 'text-danger fw-semibold'
                        : undefined
                    }
                  >
                    {formatMoneda(cliente.saldoCuentaCorriente)}
                  </span>
                </td>
                {canEdit ? (
                  <td className="text-end">
                    <div className="btn-group btn-group-sm">
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={() => onEdit(cliente)}
                        title="Editar"
                      >
                        <i className="bi bi-pencil" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={() => onDelete(cliente)}
                        title="Eliminar"
                      >
                        <i className="bi bi-trash" />
                      </button>
                    </div>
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
            Mostrando {rangeStart}–{rangeEnd} de {clientes.length} clientes
          </small>
          <nav aria-label="Paginación de clientes">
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
