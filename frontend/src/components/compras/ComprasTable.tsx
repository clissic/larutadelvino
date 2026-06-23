import { Link } from 'react-router-dom';
import type { Compra } from '../../types/compra';
import {
  ESTADO_COMPRA_BADGE,
  ESTADO_COMPRA_LABELS,
  formatFecha,
  formatMoneda,
} from '../../types/compra';

interface ComprasTableProps {
  compras: Compra[];
  canEdit: boolean;
}

export function ComprasTable({ compras, canEdit }: ComprasTableProps) {
  if (compras.length === 0) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center text-muted py-5">
          <i className="bi bi-cart-plus fs-1 d-block mb-2" />
          No hay compras registradas.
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
              <th>Proveedor</th>
              <th>Ubicación</th>
              <th>Estado</th>
              <th className="text-end">Total</th>
              <th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {compras.map((compra) => (
              <tr key={compra.id}>
                <td className="fw-medium">{compra.numero}</td>
                <td>{formatFecha(compra.fecha)}</td>
                <td>{compra.proveedorNombre}</td>
                <td>{compra.ubicacionDestinoNombre}</td>
                <td>
                  <span className={`badge ${ESTADO_COMPRA_BADGE[compra.estado]}`}>
                    {ESTADO_COMPRA_LABELS[compra.estado]}
                  </span>
                </td>
                <td className="text-end">{formatMoneda(compra.total)}</td>
                <td className="text-end">
                  {compra.estado === 'BORRADOR' && canEdit ? (
                    <Link
                      to={`/compras/${compra.id}`}
                      className="btn btn-sm btn-outline-primary"
                    >
                      <i className="bi bi-pencil me-1" />
                      Editar
                    </Link>
                  ) : (
                    <Link
                      to={`/compras/${compra.id}`}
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
