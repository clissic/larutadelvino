import type { StockValueKpi } from '../../types/dashboard';
import { formatCantidad, formatMoneda } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';
import { labelPresentacion } from '../../types/producto';

interface StockValueModalProps {
  show: boolean;
  stockValue: StockValueKpi;
  onClose: () => void;
}

export function StockValueModal({
  show,
  stockValue,
  onClose,
}: StockValueModalProps) {
  if (!show) {
    return null;
  }

  const hasItems = stockValue.items.length > 0;

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">{indicadorLabel('Valor de stock', 'sin')}</h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Cerrar"
              />
            </div>

            <div className="modal-body">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
                <span className="fs-4 fw-semibold mb-0">
                  {formatMoneda(stockValue.total)}
                </span>
              </div>

              <section className="mb-4">
                <h6 className="text-uppercase text-muted small fw-semibold mb-2">
                  Cómo se calcula
                </h6>
                <p className="mb-3">
                  Estima el valor de reposición del inventario de mercadería a{' '}
                  <strong>costo promedio</strong>, no a precio de venta.
                </p>
                <div className="card border-0 app-data-table-card mb-3">
                  <div className="card-body py-3">
                    <p className="font-monospace small mb-2">
                      Stock actual (p) = Σ movimientos de stock del producto
                    </p>
                    <p className="font-monospace small mb-2">
                      Costo promedio (p) = Σ subtotal compras recibidas ÷ Σ
                      cantidad comprada
                    </p>
                    <p className="font-monospace small mb-0">
                      Valor stock = Σ [ stock actual × costo promedio ]
                    </p>
                  </div>
                </div>
                <ul className="text-muted small mb-0 ps-3">
                  <li>
                    Solo productos activos con stock mayor a cero en el total
                    (todas las ubicaciones).
                  </li>
                  <li>
                    Las compras deben estar en estado recibida; líneas de
                    mercadería únicamente.
                  </li>
                  <li>
                    Si no hay compras históricas, se usa el precio de compra del
                    catálogo.
                  </li>
                  <li>
                    Los envases vacíos (categoría Botellas) no se incluyen en
                    este indicador.
                  </li>
                </ul>
              </section>

              <section>
                <h6 className="text-uppercase text-muted small fw-semibold mb-2">
                  Detalle por producto
                </h6>
                {hasItems ? (
                  <div className="card border-0 app-data-table-card">
                    <div className="table-responsive">
                      <table className="table table-sm align-middle mb-0">
                        <thead>
                          <tr>
                            <th>Producto</th>
                            <th>Presentación</th>
                            <th className="text-end">Stock</th>
                            <th className="text-end">
                              {indicadorLabel('Costo prom.', 'sin')}
                            </th>
                            <th className="text-end">
                              {indicadorLabel('Valor', 'sin')}
                            </th>

                          </tr>
                        </thead>
                        <tbody>
                          {stockValue.items.map((item) => (
                            <tr key={item.productId}>
                              <td>
                                <div className="fw-medium">{item.linea}</div>
                                {item.descripcion ? (
                                  <div className="text-muted small">
                                    {item.descripcion}
                                  </div>
                                ) : null}
                                <div className="text-muted small">
                                  {item.productCode}
                                </div>
                              </td>
                              <td>{labelPresentacion(item.presentacion)}</td>
                              <td className="text-end">
                                {formatCantidad(item.stockActual)}
                              </td>
                              <td className="text-end">
                                {formatMoneda(item.averageCost)}
                              </td>
                              <td className="text-end fw-medium">
                                {formatMoneda(item.value)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="table-light">
                            <td colSpan={4} className="text-end fw-semibold">
                              Total
                            </td>
                            <td className="text-end fw-semibold">
                              {formatMoneda(stockValue.total)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4 text-muted">
                    No hay productos con stock valorizable en este momento.
                  </div>
                )}
              </section>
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
