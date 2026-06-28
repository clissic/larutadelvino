import type { PurchasesMonthKpi } from '../../types/dashboard';
import { formatMoneda } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';

interface PurchasesMonthModalProps {
  show: boolean;
  purchases: PurchasesMonthKpi;
  onClose: () => void;
}

export function PurchasesMonthModal({
  show,
  purchases,
  onClose,
}: PurchasesMonthModalProps) {
  if (!show) {
    return null;
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Compras recibidas del mes</h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Cerrar"
              />
            </div>
            <div className="modal-body">
              <div className="row g-3 mb-4">
                <div className="col-md-4">
                  <div className="border rounded p-3 h-100">
                    <p className="text-muted small mb-1">Compras</p>
                    <p className="h5 mb-0">{purchases.count}</p>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="border rounded p-3 h-100">
                    <p className="text-muted small mb-1">
                      {indicadorLabel('Total', 'con')}
                    </p>
                    <p className="h5 mb-0">{formatMoneda(purchases.total)}</p>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="border rounded p-3 h-100">
                    <p className="text-muted small mb-1">
                      {indicadorLabel('Crédito aplicado', 'sin')}
                    </p>
                    <p className="h5 mb-0">
                      {formatMoneda(purchases.creditApplied)}
                    </p>
                  </div>
                </div>
              </div>

              {purchases.items.length === 0 ? (
                <p className="text-muted mb-0">
                  Sin compras recibidas en el período.
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-sm align-middle mb-0">
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        <th>Proveedor</th>
                        <th className="text-end">{indicadorLabel('Total', 'con')}</th>
                        <th className="text-end">
                          {indicadorLabel('Crédito', 'sin')}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {purchases.items.map((item) => (
                        <tr key={item.purchaseId}>
                          <td>{item.date}</td>
                          <td>{item.supplierName}</td>
                          <td className="text-end">{formatMoneda(item.total)}</td>
                          <td className="text-end">
                            {item.creditApplied > 0
                              ? formatMoneda(item.creditApplied)
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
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
