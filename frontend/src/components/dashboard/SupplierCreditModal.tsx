import type { SupplierCreditKpi } from '../../types/dashboard';
import { formatMoneda } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';

interface SupplierCreditModalProps {
  show: boolean;
  supplierCredit: SupplierCreditKpi;
  onClose: () => void;
}

export function SupplierCreditModal({
  show,
  supplierCredit,
  onClose,
}: SupplierCreditModalProps) {
  if (!show) {
    return null;
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">
                {indicadorLabel('Crédito disponible en proveedores', 'sin')}
              </h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Cerrar"
              />
            </div>
            <div className="modal-body">
              <p className="text-muted small">
                Saldo acumulado s/IVA por notas de crédito confirmadas,
                disponible para aplicar en compras.
              </p>
              {supplierCredit.items.length === 0 ? (
                <p className="text-muted mb-0">Sin crédito disponible.</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-sm align-middle mb-0">
                    <thead>
                      <tr>
                        <th>Código</th>
                        <th>Proveedor</th>
                        <th className="text-end">{indicadorLabel('Crédito', 'sin')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {supplierCredit.items.map((item) => (
                        <tr key={item.supplierId}>
                          <td>{item.supplierCode}</td>
                          <td>{item.supplierName}</td>
                          <td className="text-end">{formatMoneda(item.credit)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="fw-semibold">
                        <td colSpan={2}>{indicadorLabel('Total', 'sin')}</td>
                        <td className="text-end">
                          {formatMoneda(supplierCredit.total)}
                        </td>
                      </tr>
                    </tfoot>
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
