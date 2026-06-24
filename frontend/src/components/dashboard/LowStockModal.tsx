import type { LowStockKpi } from '../../types/dashboard';
import { formatCantidad } from '../../types/dashboard';
import { labelPresentacion } from '../../types/producto';

interface LowStockModalProps {
  show: boolean;
  lowStock: LowStockKpi;
  onClose: () => void;
}

export function LowStockModal({ show, lowStock, onClose }: LowStockModalProps) {
  if (!show) {
    return null;
  }

  const hasItems = lowStock.items.length > 0;

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Productos con bajo stock</h5>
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
                    Productos con stock menor a{' '}
                    <strong>{formatCantidad(lowStock.threshold)}</strong> unidades
                    en alguna ubicación.
                  </p>
                  <div className="card border-0 app-data-table-card">
                    <div className="table-responsive">
                      <table className="table table-sm align-middle mb-0">
                        <thead>
                          <tr>
                            <th>Producto</th>
                            <th>Presentación</th>
                            <th>Ubicación</th>
                            <th className="text-end">Cantidad</th>
                          </tr>
                        </thead>
                        <tbody>
                          {lowStock.items.map((item) => (
                            <tr key={`${item.productId}-${item.ubicacionId}`}>
                              <td>
                                <div className="fw-medium">{item.linea}</div>
                                {item.descripcion ? (
                                  <div className="text-muted small">
                                    {item.descripcion}
                                  </div>
                                ) : null}
                              </td>
                              <td>{labelPresentacion(item.presentacion)}</td>
                              <td>{item.ubicacionNombre}</td>
                              <td className="text-end">
                                <span className="badge text-bg-danger">
                                  {formatCantidad(item.quantity)}
                                </span>
                              </td>
                            </tr>
                          ))}                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-4">
                  <i className="bi bi-check-circle text-success fs-1 d-block mb-3" />
                  <p className="mb-0">
                    No se registran productos con stock menor a{' '}
                    <strong>{formatCantidad(lowStock.threshold)}</strong> unidades
                    en ninguna ubicación.                  </p>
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
