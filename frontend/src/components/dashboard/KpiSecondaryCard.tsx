import type { KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  indicadorLabel,
  type BaseIvaIndicador,
} from '../../utils/indicador-iva';

interface KpiSecondaryCardProps {
  label: string;
  value: string;
  icon: string;
  variant?: 'default' | 'danger' | 'info' | 'success' | 'warning';
  /** Base imponible del monto mostrado (se agrega al label). */
  ivaBase?: BaseIvaIndicador;
  subtitle?: string;
  onClick?: () => void;
  linkTo?: string;
}

const VARIANT_CLASS: Record<
  NonNullable<KpiSecondaryCardProps['variant']>,
  string
> = {
  default: '',
  danger: 'dashboard-kpi-secondary--danger',
  info: 'dashboard-kpi-secondary--info',
  success: 'dashboard-kpi-secondary--success',
  warning: 'dashboard-kpi-secondary--warning',
};

function CardBody({
  label,
  value,
  icon,
  variant,
  subtitle,
}: Pick<
  KpiSecondaryCardProps,
  'label' | 'value' | 'icon' | 'variant' | 'subtitle'
>) {
  return (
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
      {subtitle ? (
        <p className="dashboard-kpi-secondary__subtitle text-muted small mb-0 mt-1">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

export function KpiSecondaryCard({
  label,
  value,
  icon,
  variant = 'default',
  ivaBase,
  subtitle,
  onClick,
  linkTo,
}: KpiSecondaryCardProps) {
  const isInteractive = Boolean(onClick || linkTo);
  const displayLabel = indicadorLabel(label, ivaBase);

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!onClick) {
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onClick();
    }
  }

  const className = `dashboard-card dashboard-kpi-secondary h-100 ${VARIANT_CLASS[variant]} ${
    isInteractive ? 'dashboard-kpi-secondary--interactive' : ''
  }`.trim();

  if (linkTo) {
    return (
      <div className="col">
        <Link to={linkTo} className={`${className} text-decoration-none d-block`}>
          <CardBody
            label={displayLabel}
            value={value}
            icon={icon}
            variant={variant}
            subtitle={subtitle}
          />
        </Link>
      </div>
    );
  }

  return (
    <div className="col">
      <article
        className={className}
        onClick={onClick}
        onKeyDown={handleKeyDown}
        role={isInteractive ? 'button' : undefined}
        tabIndex={isInteractive ? 0 : undefined}
        aria-label={
          isInteractive ? `${displayLabel}: ${value}. Ver detalle` : undefined
        }
      >
        <CardBody
          label={displayLabel}
          value={value}
          icon={icon}
          variant={variant}
          subtitle={subtitle}
        />
      </article>
    </div>
  );
}
