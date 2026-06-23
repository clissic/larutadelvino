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

interface VentasTableProps {
  ventas: Venta[];
  canEdit: boolean;
}

export function VentasTable({ ventas, canEdit }: VentasTableProps) {
  if (ventas.length === 0) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center text-muted py-5">
          <i className="bi bi-receipt fs-1 d-block mb-2" />
          No hay ventas registradas.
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
              <th>Número</th>
              <th>Fecha</th>
              <th>Cliente</th>
              <th>Forma de pago</th>
              <th>Estado</th>
              <th className="text-end">Total</th>
              <th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {ventas.map((venta) => (
              <tr key={venta.id}>
                <td className="fw-medium">{venta.numero}</td>
                <td>{formatFecha(venta.fecha)}</td>
                <td>{venta.clienteNombre}</td>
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
                  {venta.estado === 'BORRADOR' && canEdit ? (
                    <Link
                      to={`/ventas/${venta.id}`}
                      className="btn btn-sm btn-outline-primary"
                    >
                      <i className="bi bi-pencil me-1" />
                      Editar
                    </Link>
                  ) : (
                    <Link
                      to={`/ventas/${venta.id}`}
                      className="btn btn-sm btn-outline-secondary"
                    >
                      <i className="bi bi-eye me-1" />
                      Ver
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
