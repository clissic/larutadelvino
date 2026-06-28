import { useEffect, useMemo, useState } from 'react';
import type { CatalogMarginKpi } from '../../types/dashboard';
import { formatMoneda, formatPorcentaje } from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';
import {
  applyCatalogDiscount,
  averageCatalogMarginPercent,
  calcCatalogMarginPercent,
} from '../../utils/catalog-margin';

interface CatalogMarginModalProps {
  show: boolean;
  catalogMargin: CatalogMarginKpi;
  onClose: () => void;
}

function parseDiscountInput(value: string): number {
  if (value.trim() === '') {
    return 0;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    return 0;
  }

  return Math.min(100, Math.max(0, parsed));
}

export function CatalogMarginModal({
  show,
  catalogMargin,
  onClose,
}: CatalogMarginModalProps) {
  const [purchaseDiscountInput, setPurchaseDiscountInput] = useState('0');
  const [saleDiscountInput, setSaleDiscountInput] = useState('0');

  const purchaseDiscount = parseDiscountInput(purchaseDiscountInput);
  const saleDiscount = parseDiscountInput(saleDiscountInput);
  const hasSimulation = purchaseDiscount > 0 || saleDiscount > 0;

  useEffect(() => {
    if (!show) {
      setPurchaseDiscountInput('0');
      setSaleDiscountInput('0');
    }
  }, [show]);

  const rows = useMemo(
    () =>
      catalogMargin.items.map((item) => {
        const precioCompra = applyCatalogDiscount(
          item.precioCompra,
          purchaseDiscount,
        );
        const precioVenta = applyCatalogDiscount(
          item.precioVenta,
          saleDiscount,
        );

        return {
          ...item,
          precioCompraAjustado: precioCompra,
          precioVentaAjustado: precioVenta,
          marginPercentAjustado: calcCatalogMarginPercent(
            precioCompra,
            precioVenta,
          ),
        };
      }),
    [catalogMargin.items, purchaseDiscount, saleDiscount],
  );

  const simulatedAverage = useMemo(
    () =>
      averageCatalogMarginPercent(
        rows.map((row) => row.marginPercentAjustado),
      ),
    [rows],
  );

  if (!show) {
    return null;
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-xl modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Relación compra–venta</h5>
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
                  {hasSimulation && simulatedAverage !== null
                    ? formatPorcentaje(simulatedAverage)
                    : catalogMargin.averageMarginPercent !== null
                      ? formatPorcentaje(catalogMargin.averageMarginPercent)
                      : '—'}
                </span>
                {hasSimulation ? (
                  <span className="badge text-bg-secondary">
                    Simulación con descuentos
                  </span>
                ) : null}
              </div>

              <section className="mb-4">
                <h6 className="text-uppercase text-muted small fw-semibold mb-2">
                  Cómo se calcula
                </h6>
                <div className="card border-0 app-data-table-card mb-3">
                  <div className="card-body py-3">
                    <p className="font-monospace small mb-2">
                      Ganancia = Precio de venta − Precio de compra
                    </p>
                    <p className="font-monospace small mb-2">
                      Margen % = (Ganancia ÷ Precio de compra) × 100
                    </p>
                    <p className="font-monospace small mb-0">
                      Promedio = media simple de los márgenes de productos activos
                      con precio de compra mayor a cero
                    </p>
                  </div>
                </div>
                <p className="text-muted small mb-0">
                  Basado en los precios del catálogo (c/IVA). No depende del período del
                  dashboard ni de ventas reales del mes.
                </p>
              </section>

              <section className="mb-4">
                <h6 className="text-uppercase text-muted small fw-semibold mb-2">
                  Simular descuentos
                </h6>
                <div className="row g-3">
                  <div className="col-sm-6">
                    <label
                      htmlFor="catalog-purchase-discount"
                      className="form-label small mb-1"
                    >
                      Descuento en compra (%)
                    </label>
                    <input
                      id="catalog-purchase-discount"
                      type="number"
                      min={0}
                      max={100}
                      step={0.1}
                      className="form-control form-control-sm"
                      value={purchaseDiscountInput}
                      onChange={(event) =>
                        setPurchaseDiscountInput(event.target.value)
                      }
                    />
                  </div>
                  <div className="col-sm-6">
                    <label
                      htmlFor="catalog-sale-discount"
                      className="form-label small mb-1"
                    >
                      Descuento en venta (%)
                    </label>
                    <input
                      id="catalog-sale-discount"
                      type="number"
                      min={0}
                      max={100}
                      step={0.1}
                      className="form-control form-control-sm"
                      value={saleDiscountInput}
                      onChange={(event) =>
                        setSaleDiscountInput(event.target.value)
                      }
                    />
                  </div>
                </div>
              </section>

              <section>
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                  <h6 className="text-uppercase text-muted small fw-semibold mb-0">
                    Productos del catálogo
                  </h6>
                  <span className="text-muted small">
                    {catalogMargin.eligibleCount} de {catalogMargin.productCount}{' '}
                    con margen calculable
                  </span>
                </div>

                {rows.length > 0 ? (
                  <div className="card border-0 app-data-table-card">
                    <div className="table-responsive">
                      <table className="table table-sm align-middle mb-0">
                        <thead>
                          <tr>
                            <th>Código</th>
                            <th>Producto</th>
                            <th className="text-end">{indicadorLabel('Compra', 'con')}</th>
                            <th className="text-end">{indicadorLabel('Venta', 'con')}</th>

                            <th className="text-end">Margen</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((row) => (
                            <tr key={row.productId}>
                              <td className="font-monospace small">
                                {row.productCode}
                              </td>
                              <td>{row.productName}</td>
                              <td className="text-end">
                                {formatMoneda(
                                  hasSimulation
                                    ? row.precioCompraAjustado
                                    : row.precioCompra,
                                )}
                              </td>
                              <td className="text-end">
                                {formatMoneda(
                                  hasSimulation
                                    ? row.precioVentaAjustado
                                    : row.precioVenta,
                                )}
                              </td>
                              <td className="text-end fw-medium">
                                {hasSimulation
                                  ? row.marginPercentAjustado !== null
                                    ? formatPorcentaje(row.marginPercentAjustado)
                                    : '—'
                                  : row.marginPercent !== null
                                    ? formatPorcentaje(row.marginPercent)
                                    : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted mb-0">
                    No hay productos activos en el catálogo.
                  </p>
                )}
              </section>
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
