import type { StockRotationKpi } from '../../types/dashboard';
import {
  formatMoneda,
  formatRotacion,
  STOCK_ROTATION_BADGE,
} from '../../types/dashboard';
import { indicadorLabel } from '../../utils/indicador-iva';


interface StockRotationModalProps {
  show: boolean;
  rotation: StockRotationKpi;
  onClose: () => void;
}

const LEVEL_DESCRIPTIONS = {
  high: 'El inventario se renueva con frecuencia. Indica buena liquidez del stock.',
  medium:
    'Rotación moderada. El stock circula a un ritmo intermedio durante el período.',
  low: 'El inventario rota lentamente. Puede haber exceso de stock o baja demanda.',
  none: 'No hay costo de productos vendidos o inventario promedio suficiente para calcular la rotación.',
} as const;

export function StockRotationModal({
  show,
  rotation,
  onClose,
}: StockRotationModalProps) {
  if (!show) {
    return null;
  }

  const { high, low } = rotation.levelThresholds;
  const displayValue =
    rotation.level === 'none' ? '—' : formatRotacion(rotation.value);

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Rotación de stock</h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Cerrar"
              />
            </div>

            <div className="modal-body">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
                <span className="fs-4 fw-semibold mb-0">{displayValue}</span>
                <span className={`badge ${STOCK_ROTATION_BADGE[rotation.level]}`}>
                  {rotation.levelLabel}
                </span>
              </div>

              <section className="mb-4">
                <h6 className="text-uppercase text-muted small fw-semibold mb-2">
                  Cómo se calcula
                </h6>
                <p className="mb-3">
                  La rotación mide cuántas veces se renueva el inventario durante el
                  mes. Se obtiene dividiendo el{' '}
                  <strong>costo de productos vendidos (CPV)</strong> del período entre
                  el <strong>inventario promedio</strong> valorizado.
                </p>
                <div className="card border-0 app-data-table-card mb-3">
                  <div className="card-body py-3">
                    <p className="font-monospace small mb-2">
                      Rotación = CPV del mes ÷ Inventario promedio
                    </p>
                    <p className="font-monospace small mb-0 text-muted">
                      Inventario promedio = (Valor stock al inicio + Valor stock al
                      cierre) ÷ 2
                    </p>
                  </div>
                </div>
                <p className="text-muted small mb-0">
                  El valor del inventario se calcula desde los movimientos de stock y
                  el costo promedio ponderado de cada producto según las compras
                  recibidas.
                </p>
              </section>

              <section className="mb-4">
                <h6 className="text-uppercase text-muted small fw-semibold mb-2">
                  Valores del período actual
                </h6>
                <div className="card border-0 app-data-table-card">
                  <div className="table-responsive">
                    <table className="table table-sm align-middle mb-0">
                      <tbody>
                        <tr>
                          <td>
                            {indicadorLabel('Costo de productos vendidos (CPV)', 'sin')}
                          </td>
                          <td className="text-end fw-medium">
                            {formatMoneda(rotation.costOfGoodsSold)}
                          </td>
                        </tr>
                        <tr>
                          <td>{indicadorLabel('Inventario promedio', 'sin')}</td>

                          <td className="text-end fw-medium">
                            {formatMoneda(rotation.averageInventory)}
                          </td>
                        </tr>
                        <tr>
                          <td>Rotación calculada</td>
                          <td className="text-end fw-medium">{displayValue}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>

              <section>
                <h6 className="text-uppercase text-muted small fw-semibold mb-2">
                  Niveles de rotación
                </h6>
                <div className="d-flex flex-column gap-2">
                  <div className="card border-0 app-data-table-card">
                    <div className="card-body py-3 d-flex gap-3">
                      <span className={`badge ${STOCK_ROTATION_BADGE.high} align-self-start`}>
                        Alta
                      </span>
                      <div>
                        <p className="small fw-medium mb-1">
                          ≥ {formatRotacion(high)}
                        </p>
                        <p className="small text-muted mb-0">
                          {LEVEL_DESCRIPTIONS.high}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="card border-0 app-data-table-card">
                    <div className="card-body py-3 d-flex gap-3">
                      <span
                        className={`badge ${STOCK_ROTATION_BADGE.medium} align-self-start`}
                      >
                        Media
                      </span>
                      <div>
                        <p className="small fw-medium mb-1">
                          ≥ {formatRotacion(low)} y &lt; {formatRotacion(high)}
                        </p>
                        <p className="small text-muted mb-0">
                          {LEVEL_DESCRIPTIONS.medium}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="card border-0 app-data-table-card">
                    <div className="card-body py-3 d-flex gap-3">
                      <span className={`badge ${STOCK_ROTATION_BADGE.low} align-self-start`}>
                        Baja
                      </span>
                      <div>
                        <p className="small fw-medium mb-1">
                          &lt; {formatRotacion(low)}
                        </p>
                        <p className="small text-muted mb-0">
                          {LEVEL_DESCRIPTIONS.low}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="card border-0 app-data-table-card">
                    <div className="card-body py-3 d-flex gap-3">
                      <span
                        className={`badge ${STOCK_ROTATION_BADGE.none} align-self-start`}
                      >
                        Sin datos
                      </span>
                      <div>
                        <p className="small text-muted mb-0">
                          {LEVEL_DESCRIPTIONS.none}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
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
