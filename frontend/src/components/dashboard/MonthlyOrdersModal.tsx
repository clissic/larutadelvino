import type { MonthlyOrdersKpi } from '../../types/dashboard';
import { formatCantidad, formatMoneda } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';
import { formatFecha } from '../../types/venta';


interface MonthlyOrdersModalProps {
  show: boolean;
  monthlyOrders: MonthlyOrdersKpi;
  onClose: () => void;
}

export function MonthlyOrdersModal({
  show,
  monthlyOrders,
  onClose,
}: MonthlyOrdersModalProps) {
  if (!show) {
    return null;
  }

  const hasItems = monthlyOrders.items.length > 0;

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Ventas del mes</h5>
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
                    Ventas confirmadas, despachadas o entregadas del período (
                    <strong>{formatCantidad(monthlyOrders.count)}</strong>).
                  </p>
                  <div className="card border-0 app-data-table-card">
                    <div className="table-responsive">
                      <table className="table table-sm align-middle mb-0 text-body">
                        <thead>
                          <tr>
                            <th>Fecha</th>
                            <th>Cliente</th>
                            <th>Ubicación</th>
                            <th className="text-end">{indicadorLabel('Monto', 'con')}</th>

                          </tr>
                        </thead>
                        <tbody>
                          {monthlyOrders.items.map((item) => (
                            <tr key={item.orderId}>
                              <td>{formatFecha(item.date)}</td>
                              <td>{item.clientName}</td>
                              <td>{item.locationName}</td>
                              <td className="text-end">
                                {formatMoneda(item.total)}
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
                  <i className="bi bi-cart-x text-muted fs-1 d-block mb-3" />
                  <p className="mb-0">
                    No se registran pedidos en el período seleccionado.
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
