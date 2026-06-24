import type { KeyboardEvent } from 'react';

interface KpiSecondaryCardProps {
  label: string;
  value: string;
  icon: string;
  variant?: 'default' | 'danger' | 'info';
  onClick?: () => void;
}

const VARIANT_CLASS: Record<
  NonNullable<KpiSecondaryCardProps['variant']>,
  string
> = {
  default: '',
  danger: 'dashboard-kpi-secondary--danger',
  info: 'dashboard-kpi-secondary--info',
};

export function KpiSecondaryCard({
  label,
  value,
  icon,
  variant = 'default',
  onClick,
}: KpiSecondaryCardProps) {
  const isInteractive = Boolean(onClick);

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!onClick) {
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onClick();
    }
  }

  return (
    <div className="col">
      <article
        className={`dashboard-card dashboard-kpi-secondary h-100 ${VARIANT_CLASS[variant]} ${
          isInteractive ? 'dashboard-kpi-secondary--interactive' : ''
        }`.trim()}
        onClick={onClick}
        onKeyDown={handleKeyDown}
        role={isInteractive ? 'button' : undefined}
        tabIndex={isInteractive ? 0 : undefined}
        aria-label={
          isInteractive ? `${label}: ${value}. Ver detalle` : undefined
        }
      >
        <div className="card-body p-3 p-md-4">
          <div className="d-flex align-items-center gap-2 mb-2">
            <span
              className={`dashboard-kpi-secondary__icon-wrap dashboard-kpi-secondary__icon-wrap--${variant}`}
              aria-hidden
            >
              <i className={`bi ${icon}`} />
            </span>
            <span className="dashboard-kpi-secondary__label">{label}</span>
          </div>
          <p className="dashboard-kpi-secondary__value mb-0">{value}</p>
        </div>
      </article>
    </div>
  );
}