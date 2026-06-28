import type { OverdueCustomersKpi } from '../../types/dashboard';
import { formatCantidad, formatMoneda } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';


interface OverdueCustomersModalProps {
  show: boolean;
  overdueCustomers: OverdueCustomersKpi;
  onClose: () => void;
}

export function OverdueCustomersModal({
  show,
  overdueCustomers,
  onClose,
}: OverdueCustomersModalProps) {
  if (!show) {
    return null;
  }

  const hasItems = overdueCustomers.items.length > 0;

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Clientes morosos</h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Cerrar"
              />
            </div>

            <div className="modal-body">
              {hasItems ? (
                <>
                  <p className="text-muted small mb-3">
                    Clientes con ventas en cuenta corriente impagas con más de{' '}
                    <strong>{formatCantidad(overdueCustomers.creditDays)}</strong>{' '}
                    días desde la fecha de la venta.
                  </p>
                  <div className="card border-0 app-data-table-card">
                    <div className="table-responsive">
                      <table className="table table-sm align-middle mb-0">
                        <thead>
                          <tr>
                            <th>Cliente</th>
                            <th>Código</th>
                            <th className="text-end">
                              {indicadorLabel('Saldo vencido', 'con')}
                            </th>

                          </tr>
                        </thead>
                        <tbody>
                          {overdueCustomers.items.map((item) => (
                            <tr key={item.clientId}>
                              <td>{item.clientName}</td>
                              <td className="text-muted">{item.clientCode}</td>
                              <td className="text-end">
                                <span className="badge text-bg-danger">
                                  {formatMoneda(item.overdueBalance)}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-4">
                  <i className="bi bi-check-circle text-success fs-1 d-block mb-3" />
                  <p className="mb-0">
                    No se registran clientes con deuda vencida a más de{' '}
                    <strong>{formatCantidad(overdueCustomers.creditDays)}</strong>{' '}
                    días.
                  </p>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  );
}
