import type { ClienteDeuda } from '../../types/cobranza';
import { formatFecha, formatMoneda } from '../../types/cobranza';

interface ClienteDeudaCardProps {
  deuda: ClienteDeuda | null;
  loading: boolean;
}

export function ClienteDeudaCard({ deuda, loading }: ClienteDeudaCardProps) {
  if (loading) {
    return (
      <div className="card border-0 shadow-sm app-data-table-card mb-4">
        <div className="card-body text-center py-4">
          <div className="spinner-border spinner-border-sm text-primary" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!deuda) {
    return null;
  }

  return (
    <div className="card border-0 shadow-sm app-data-table-card mb-4">
      <div className="card-header">
        <span className="fw-semibold">
          Deuda de {deuda.codigo} — {deuda.razonSocial}
        </span>
      </div>
      <div className="card-body">
        <div className="row g-3 mb-3">
          <div className="col-md-4">
            <div className="text-muted small">Saldo cuenta corriente</div>
            <div className="fs-4 fw-semibold text-danger">
              {formatMoneda(deuda.saldoCuentaCorriente)}
            </div>
          </div>
          {deuda.limiteCredito !== null ? (
            <div className="col-md-4">
              <div className="text-muted small">Límite de crédito</div>
              <div className="fs-5">{formatMoneda(deuda.limiteCredito)}</div>
            </div>
          ) : null}
          <div className="col-md-4">
            <div className="text-muted small">Ventas pendientes</div>
            <div className="fs-5">{deuda.ventasPendientes.length}</div>
          </div>
        </div>

        {deuda.ventasPendientes.length > 0 ? (
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th>Venta</th>
                  <th>Fecha</th>
                  <th className="text-end">Total</th>
                  <th className="text-end">Pagado</th>
                  <th className="text-end">Pendiente</th>
                </tr>
              </thead>
              <tbody>
                {deuda.ventasPendientes.map((venta) => (
                  <tr key={venta.id}>
                    <td className="fw-medium">{venta.numero}</td>
                    <td>{formatFecha(venta.fecha)}</td>
                    <td className="text-end">{formatMoneda(venta.total)}</td>
                    <td className="text-end">{formatMoneda(venta.montoPagado)}</td>
                    <td className="text-end fw-semibold">
                      {formatMoneda(venta.saldoPendiente)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted mb-0">No hay ventas pendientes de cobro.</p>
        )}
      </div>
    </div>
  );
}
