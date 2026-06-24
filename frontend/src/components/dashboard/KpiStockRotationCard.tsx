import { useState, type KeyboardEvent } from 'react';
import type { StockRotationKpi } from '../../types/dashboard';
import {
  formatRotacion,
  STOCK_ROTATION_BADGE,
} from '../../types/dashboard';
import { StockRotationModal } from './StockRotationModal';

interface KpiStockRotationCardProps {
  rotation: StockRotationKpi;
}

const METER_FILL: Record<StockRotationKpi['level'], number> = {
  high: 100,
  medium: 62,
  low: 28,
  none: 0,
};

const METER_CLASS: Record<StockRotationKpi['level'], string> = {
  high: 'dashboard-rotation-meter__fill--high',
  medium: 'dashboard-rotation-meter__fill--medium',
  low: 'dashboard-rotation-meter__fill--low',
  none: 'dashboard-rotation-meter__fill--none',
};

export function KpiStockRotationCard({ rotation }: KpiStockRotationCardProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const displayValue =
    rotation.level === 'none' ? '—' : formatRotacion(rotation.value);

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setModalOpen(true);
    }
  }

  return (
    <>
      <div className="col">
        <article
          className="dashboard-card dashboard-kpi-secondary dashboard-kpi-rotation dashboard-kpi-secondary--interactive h-100"
          onClick={() => setModalOpen(true)}
          onKeyDown={handleKeyDown}
          role="button"
          tabIndex={0}
          aria-label={`Rotación de stock: ${displayValue}, ${rotation.levelLabel}. Ver detalle`}
        >
          <div className="card-body p-3 p-md-4 d-flex flex-column">
            <div className="d-flex align-items-center gap-2 mb-2">
              <span
                className="dashboard-kpi-secondary__icon-wrap dashboard-kpi-secondary__icon-wrap--info"
                aria-hidden
              >
                <i className="bi bi-arrow-repeat" />
              </span>
              <span className="dashboard-kpi-secondary__label">Rotación de stock</span>
            </div>

            <p className="dashboard-kpi-secondary__value mb-2">{displayValue}</p>

            <span
              className={`badge ${STOCK_ROTATION_BADGE[rotation.level]} align-self-start mb-3`}
            >
              {rotation.levelLabel}
            </span>

            <div className="dashboard-rotation-meter mt-auto">
              <div className="dashboard-rotation-meter__zones" aria-hidden>
                <span />
                <span />
                <span />
              </div>
              <div
                className={`dashboard-rotation-meter__fill ${METER_CLASS[rotation.level]}`}
                style={{ width: `${METER_FILL[rotation.level]}%` }}
                role="presentation"
              />
            </div>
          </div>
        </article>
      </div>

      <StockRotationModal
        show={modalOpen}
        rotation={rotation}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
