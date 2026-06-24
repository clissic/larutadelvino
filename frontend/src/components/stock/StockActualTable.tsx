import { useEffect, useMemo, useState } from 'react';
import type { StockActualItem } from '../../types/stock';
import { formatCantidad } from '../../types/stock';
import { isCategoriaBotellas } from '../../types/detalle-linea';
import { labelPresentacion } from '../../types/producto';

const PRODUCTOS_PAGE_SIZE = 10;

interface StockActualTableProps {
  items: StockActualItem[];
}

function StockActualRows({ items }: { items: StockActualItem[] }) {
  return (
    <>
      {items.map((item) => (
        <tr key={`${item.productoId}-${item.ubicacionId}`}>
          <td>
            <div className="fw-medium">{item.linea}</div>
            {item.descripcion ? (
              <div className="text-muted small">{item.descripcion}</div>
            ) : null}
            <small className="text-muted">{item.productoCodigo}</small>
          </td>
          <td>{labelPresentacion(item.presentacion)}</td>
          <td>{item.ubicacionNombre}</td>
          <td className="text-end">
            <span className="fw-semibold">{formatCantidad(item.cantidad)}</span>
          </td>
          <td>{item.unidadBase}</td>
        </tr>
      ))}
    </>
  );
}

function StockActualSection({
  title,
  items,
  emptyMessage,
  paginate = false,
}: {
  title: string;
  items: StockActualItem[];
  emptyMessage: string;
  paginate?: boolean;
}) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = paginate
    ? Math.max(1, Math.ceil(items.length / PRODUCTOS_PAGE_SIZE))
    : 1;

  useEffect(() => {
    setCurrentPage(1);
  }, [items]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const visibleItems = useMemo(() => {
    if (!paginate) {
      return items;
    }

    const start = (currentPage - 1) * PRODUCTOS_PAGE_SIZE;
    return items.slice(start, start + PRODUCTOS_PAGE_SIZE);
  }, [items, currentPage, paginate]);

  const rangeStart =
    items.length === 0 ? 0 : (currentPage - 1) * PRODUCTOS_PAGE_SIZE + 1;
  const rangeEnd = paginate
    ? Math.min(currentPage * PRODUCTOS_PAGE_SIZE, items.length)
    : items.length;

  return (
    <div className="card border-0 shadow-sm app-data-table-card">
      <div className="card-header bg-transparent border-bottom py-3">
        <h2 className="h6 mb-0">{title}</h2>
      </div>

      {items.length === 0 ? (
        <div className="card-body text-center text-muted py-4">
          {emptyMessage}
        </div>
      ) : (
        <>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Presentación</th>
                  <th>Ubicación</th>
                  <th className="text-end">Cantidad</th>
                  <th>Unidad base</th>
                </tr>
              </thead>
              <tbody>
                <StockActualRows items={visibleItems} />
              </tbody>
            </table>
          </div>

          {paginate && totalPages > 1 ? (
            <div className="card-footer d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 py-3">
              <small className="text-muted">
                Mostrando {rangeStart}–{rangeEnd} de {items.length} productos
              </small>
              <nav aria-label={`Paginación de ${title.toLowerCase()}`}>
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
        </>
      )}
    </div>
  );
}

export function StockActualTable({ items }: StockActualTableProps) {
  const productos = useMemo(
    () => items.filter((item) => !isCategoriaBotellas(item.categoriaNombre)),
    [items],
  );

  const envases = useMemo(
    () => items.filter((item) => isCategoriaBotellas(item.categoriaNombre)),
    [items],
  );

  if (productos.length === 0 && envases.length === 0) {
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
    <div className="d-flex flex-column gap-4">
      <StockActualSection
        title="Productos"
        items={productos}
        emptyMessage="No hay stock de productos para los filtros seleccionados."
        paginate
      />
      <StockActualSection
        title="Envases"
        items={envases}
        emptyMessage="No hay stock de envases para los filtros seleccionados."
      />
    </div>
  );
}
