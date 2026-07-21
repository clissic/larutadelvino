import type { Cobranza } from '../../types/cobranza';
import {
  ESTADO_COBRANZA_LABELS,
  formatFecha,
  formatMoneda,
  labelMedioPago,
} from '../../types/cobranza';
import { solicitarPdf } from '../../utils/pdf-placeholder';

interface CobranzasTableProps {
  cobranzas: Cobranza[];
  canEdit?: boolean;
  onView?: (cobranza: Cobranza) => void;
  onAnular?: (cobranza: Cobranza) => void;
  anulandoId?: string | null;
}

export function CobranzasTable({
  cobranzas,
  canEdit = false,
  onView,
  onAnular,
  anulandoId,
}: CobranzasTableProps) {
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
                  <div className="btn-group btn-group-sm">
                    {onView ? (
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => onView(cobranza)}
                        title="Ver"
                      >
                        <i className="bi bi-eye" />
                      </button>
                    ) : null}
                    {(!cobranza.estado || cobranza.estado === 'ACTIVA') &&
                    canEdit &&
                    onAnular ? (
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        title="Anular"
                        disabled={anulandoId === cobranza.id}
                        onClick={() => onAnular(cobranza)}
                      >
                        {anulandoId === cobranza.id ? (
                          <span
                            className="spinner-border spinner-border-sm"
                            role="status"
                            aria-hidden="true"
                          />
                        ) : (
                          <i className="bi bi-x-circle" />
                        )}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      title="Descargar PDF"
                      onClick={() =>
                        solicitarPdf(
                          'cobranza',
                          cobranza.estado
                            ? ESTADO_COBRANZA_LABELS[cobranza.estado]
                            : undefined,
                        )
                      }
                    >
                      <i className="bi bi-file-earmark-pdf" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
