import { useEffect, useMemo, useState } from 'react';
import type { Producto } from '../../services/productos.service';
import {
  formatPrecio,
  labelEmbalaje,
  labelPresentacion,
} from '../../types/producto';

const PAGE_SIZE = 10;

interface ProductosTableProps {
  productos: Producto[];
  canEdit: boolean;
  emptyMessage?: string;
  onEdit: (producto: Producto) => void;
  onDelete: (producto: Producto) => void;
}

export function ProductosTable({
  productos,
  canEdit,
  emptyMessage = 'No hay productos cargados.',
  onEdit,
  onDelete,
}: ProductosTableProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(productos.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [productos]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const paginatedProductos = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return productos.slice(start, start + PAGE_SIZE);
  }, [productos, currentPage]);

  const rangeStart =
    productos.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, productos.length);

  if (productos.length === 0) {
    return (
      <div className="card border-0 shadow-sm app-data-table-card">
        <div className="card-body text-center text-muted py-5">
          <i className="bi bi-box-seam fs-1 d-block mb-2" />
          {emptyMessage}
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
              <th>Bodega</th>
              <th>Línea</th>
              <th>Descripción</th>
              <th>Categoría</th>
              <th>Presentación</th>
              <th>Embalaje</th>
              <th className="text-end">Compra (IVA inc.)</th>
              <th className="text-end">Venta (IVA inc.)</th>
              <th>Estado</th>
              {canEdit ? <th className="text-end">Acciones</th> : null}
            </tr>
          </thead>
          <tbody>
            {paginatedProductos.map((producto) => (
              <tr key={producto.id}>
                <td className="fw-medium">{producto.codigo}</td>
                <td>{producto.proveedorNombre}</td>
                <td>{producto.linea}</td>
                <td>{producto.descripcion ?? '—'}</td>
                <td>{producto.categoriaNombre ?? '—'}</td>
                <td>{labelPresentacion(producto.presentacion)}</td>
                <td>{labelEmbalaje(producto.embalaje)}</td>
                <td className="text-end">{formatPrecio(producto.precioCompra)}</td>
                <td className="text-end">{formatPrecio(producto.precioVenta)}</td>
                <td>
                  <span
                    className={`badge ${producto.activo ? 'text-bg-success' : 'text-bg-secondary'}`}
                  >
                    {producto.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                {canEdit ? (
                  <td className="text-end">
                    <div className="btn-group btn-group-sm">
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={() => onEdit(producto)}
                        title="Editar"
                      >
                        <i className="bi bi-pencil" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={() => onDelete(producto)}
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
            Mostrando {rangeStart}–{rangeEnd} de {productos.length} productos
          </small>
          <nav aria-label="Paginación de productos">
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
