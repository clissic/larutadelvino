import type { MovimientoStockItem } from '../../types/stock';
import { formatCantidad, labelTipoMovimiento } from '../../types/stock';

interface MovimientosTableProps {
  movimientos: MovimientoStockItem[];
}

function formatFecha(fecha: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(fecha));
}

export function MovimientosTable({ movimientos }: MovimientosTableProps) {
  if (movimientos.length === 0) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center text-muted py-5">
          <i className="bi bi-arrow-left-right fs-1 d-block mb-2" />
          No hay movimientos registrados.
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
              <th>Fecha</th>
              <th>Tipo</th>
              <th>Producto</th>
              <th>Ubicación</th>
              <th className="text-end">Cantidad</th>
              <th>Motivo</th>
            </tr>
          </thead>
          <tbody>
            {movimientos.map((mov) => (
              <tr key={mov.id}>
                <td>{formatFecha(mov.fecha)}</td>
                <td>
                  <span className="badge text-bg-secondary">
                    {labelTipoMovimiento(mov.tipo)}
                  </span>
                </td>
                <td>
                  <div>{mov.productoNombre}</div>
                  <small className="text-muted">{mov.productoCodigo}</small>
                </td>
                <td>{mov.ubicacionNombre}</td>
                <td className="text-end">
                  <span
                    className={`fw-semibold ${mov.cantidad < 0 ? 'text-danger' : 'text-success'}`}
                  >
                    {mov.cantidad > 0 ? '+' : ''}
                    {formatCantidad(mov.cantidad)}
                  </span>
                </td>
                <td className="text-muted small">{mov.motivo ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
