import type { AccountsPayableKpi } from '../../types/dashboard';
import { formatMoneda } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';

interface AccountsPayableModalProps {
  show: boolean;
  accountsPayable: AccountsPayableKpi;
  onClose: () => void;
}

export function AccountsPayableModal({
  show,
  accountsPayable,
  onClose,
}: AccountsPayableModalProps) {
  if (!show) {
    return null;
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Cuentas por pagar</h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Cerrar"
              />
            </div>
            <div className="modal-body">
              <div className="row g-3 mb-4">
                <div className="col-sm-6">
                  <div className="border rounded p-3 h-100">
                    <p className="text-muted small mb-1">
                      {indicadorLabel('Saldo total proveedores', 'con')}
                    </p>
                    <p className="h5 mb-0">{formatMoneda(accountsPayable.total)}</p>
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className="border rounded p-3 h-100">
                    <p className="text-muted small mb-1">
                      {indicadorLabel('Compras vencidas', 'con')}
                    </p>
                    <p className="h5 mb-0 text-danger">
                      {formatMoneda(accountsPayable.overdue)}
                    </p>
                  </div>
                </div>
              </div>

              <h6 className="mb-3">Saldo por proveedor</h6>
              {accountsPayable.items.length === 0 ? (
                <p className="text-muted">Sin saldo pendiente.</p>
              ) : (
                <div className="table-responsive mb-4">
                  <table className="table table-sm align-middle">
                    <thead>
                      <tr>
                        <th>Código</th>
                        <th>Proveedor</th>
                        <th className="text-end">{indicadorLabel('Saldo', 'con')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {accountsPayable.items.map((item) => (
                        <tr key={item.supplierId}>
                          <td>{item.supplierCode}</td>
                          <td>{item.supplierName}</td>
                          <td className="text-end">{formatMoneda(item.balance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {accountsPayable.overdueItems.length > 0 ? (
                <>
                  <h6 className="mb-3">Compras vencidas por proveedor</h6>
                  <div className="table-responsive">
                    <table className="table table-sm align-middle mb-0">
                      <thead>
                        <tr>
                          <th>Proveedor</th>
                          <th className="text-end">
                            {indicadorLabel('Vencido', 'con')}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {accountsPayable.overdueItems.map((item) => (
                          <tr key={item.supplierId}>
                            <td>{item.supplierName}</td>
                            <td className="text-end text-danger">
                              {formatMoneda(item.balance)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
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
