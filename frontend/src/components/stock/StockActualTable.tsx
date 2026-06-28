import { useEffect, useMemo, useState } from 'react';
import type { StockActualItem } from '../../types/stock';
import { formatCantidad } from '../../types/stock';
import { isCategoriaBotellas } from '../../types/detalle-linea';
import { labelPresentacion } from '../../types/producto';

const PRODUCTOS_PAGE_SIZE = 10;

interface StockActualTableProps {
  items: StockActualItem[];
}

export function StockActualTable({ items }: StockActualTableProps) {
  const productos = useMemo(
    () => items.filter((item) => !isCategoriaBotellas(item.categoriaNombre)),
    [items],
  );

  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(
    1,
    Math.ceil(productos.length / PRODUCTOS_PAGE_SIZE),
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [productos]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const visibleItems = useMemo(() => {
    const start = (currentPage - 1) * PRODUCTOS_PAGE_SIZE;
    return productos.slice(start, start + PRODUCTOS_PAGE_SIZE);
  }, [productos, currentPage]);

  const rangeStart =
    productos.length === 0 ? 0 : (currentPage - 1) * PRODUCTOS_PAGE_SIZE + 1;
  const rangeEnd = Math.min(
    currentPage * PRODUCTOS_PAGE_SIZE,
    productos.length,
  );

  if (productos.length === 0) {
    return (
      <div className="card border-0 shadow-sm app-data-table-card">
        <div className="card-body text-center text-muted py-5">
          <i className="bi bi-boxes fs-1 d-block mb-2" />
          No hay stock registrado para los filtros seleccionados.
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
              <th>Producto</th>
              <th>Línea</th>
              <th>Presentación</th>
              <th>Ubicación</th>
              <th className="text-end">Cantidad</th>
            </tr>
          </thead>
          <tbody>
            {visibleItems.map((item) => (
              <tr key={`${item.productoId}-${item.ubicacionId}`}>
                <td className="fw-medium">{item.productoCodigo}</td>
                <td>{item.descripcion ?? '—'}</td>
                <td>{item.linea}</td>
                <td>{labelPresentacion(item.presentacion)}</td>
                <td>{item.ubicacionNombre}</td>
                <td className="text-end">
                  <span className="stock-cantidad-value">
                    {formatCantidad(item.cantidad)}
                  </span>
                </td>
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
          <nav aria-label="Paginación de stock actual">
            <ul className="pagination pagination-sm mb-0">
              <li
                className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}
              >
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
