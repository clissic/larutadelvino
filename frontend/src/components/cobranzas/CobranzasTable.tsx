import type { Cobranza } from '../../types/cobranza';
import {
  formatFecha,
  formatMoneda,
  labelMedioPago,
} from '../../types/cobranza';

interface CobranzasTableProps {
  cobranzas: Cobranza[];
  onView?: (cobranza: Cobranza) => void;
}

export function CobranzasTable({ cobranzas, onView }: CobranzasTableProps) {
  if (cobranzas.length === 0) {
    return (
      <div className="card border-0 shadow-sm app-data-table-card">
        <div className="card-body text-center text-muted py-5">
          <i className="bi bi-cash-coin fs-1 d-block mb-2" />
          No hay cobranzas registradas.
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
              <th>Recibo</th>
              <th>Fecha</th>
              <th>Cliente</th>
              <th>Medio de pago</th>
              <th className="text-end">Monto</th>
              <th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cobranzas.map((cobranza) => (
              <tr key={cobranza.id}>
                <td className="fw-medium">{cobranza.numeroRecibo}</td>
                <td>{formatFecha(cobranza.fecha)}</td>
                <td>{cobranza.clienteNombre}</td>
                <td>{labelMedioPago(cobranza.medioPago)}</td>
                <td className="text-end">{formatMoneda(cobranza.montoTotal)}</td>
                <td className="text-end">
                  {onView ? (
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => onView(cobranza)}
                    >
                      <i className="bi bi-eye me-1" />
                      Ver
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
