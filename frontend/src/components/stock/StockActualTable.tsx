import type { StockActualItem } from '../../types/stock';
import { formatCantidad } from '../../types/stock';

interface StockActualTableProps {
  items: StockActualItem[];
}

export function StockActualTable({ items }: StockActualTableProps) {
  if (items.length === 0) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center text-muted py-5">
          <i className="bi bi-boxes fs-1 d-block mb-2" />
          No hay stock registrado para los filtros seleccionados.
        </div>
      </div>
    );
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-light">
            <tr>
              <th>Producto</th>
              <th>Ubicación</th>
              <th className="text-end">Cantidad</th>
              <th>Unidad base</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={`${item.productoId}-${item.ubicacionId}`}>
                <td>
                  <div className="fw-medium">{item.productoNombre}</div>
                  <small className="text-muted">{item.productoCodigo}</small>
                </td>
                <td>{item.ubicacionNombre}</td>
                <td className="text-end">
                  <span
                    className={`fw-semibold ${item.cantidad <= 0 ? 'text-danger' : ''}`}
                  >
                    {formatCantidad(item.cantidad)}
                  </span>
                </td>
                <td>{item.unidadBase}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
