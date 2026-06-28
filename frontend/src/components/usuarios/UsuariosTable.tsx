import { useEffect, useMemo, useState } from 'react';
import type { Usuario } from '../../services/usuarios.service';
import { labelRolUsuario } from '../../lib/permissions';

const PAGE_SIZE = 10;

interface UsuariosTableProps {
  usuarios: Usuario[];
  currentUserId?: string;
  onEdit: (usuario: Usuario) => void;
  onDelete: (usuario: Usuario) => void;
}

export function UsuariosTable({
  usuarios,
  currentUserId,
  onEdit,
  onDelete,
}: UsuariosTableProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(usuarios.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [usuarios]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const paginatedUsuarios = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return usuarios.slice(start, start + PAGE_SIZE);
  }, [usuarios, currentPage]);

  const rangeStart =
    usuarios.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, usuarios.length);

  if (usuarios.length === 0) {
    return (
      <div className="card border-0 shadow-sm app-data-table-card">
        <div className="card-body text-center text-muted py-5">
          <i className="bi bi-person-gear fs-1 d-block mb-2" />
          No hay usuarios cargados.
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
              <th>Nombre</th>
              <th>Apellido</th>
              <th>Email</th>
              <th>Teléfono</th>
              <th>Rol</th>
              <th>Estado</th>
              <th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {paginatedUsuarios.map((usuario) => {
              const isSelf = usuario.id === currentUserId;

              return (
                <tr key={usuario.id}>
                  <td className="fw-medium">{usuario.nombre}</td>
                  <td>{usuario.apellido}</td>
                  <td>{usuario.email}</td>
                  <td>{usuario.telefono ?? '—'}</td>
                  <td>{labelRolUsuario(usuario.rol)}</td>
                  <td>
                    <span
                      className={`badge ${usuario.activo ? 'text-bg-success' : 'text-bg-secondary'}`}
                    >
                      {usuario.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="text-end">
                    <div className="btn-group btn-group-sm">
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={() => onEdit(usuario)}
                        title="Editar"
                      >
                        <i className="bi bi-pencil" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={() => onDelete(usuario)}
                        disabled={isSelf}
                        title={
                          isSelf
                            ? 'No podés eliminar tu propio usuario'
                            : 'Eliminar'
                        }
                      >
                        <i className="bi bi-trash" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 ? (
        <div className="card-footer d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 py-3">
          <small className="text-muted">
            Mostrando {rangeStart}–{rangeEnd} de {usuarios.length} usuarios
          </small>
          <nav aria-label="Paginación de usuarios">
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
