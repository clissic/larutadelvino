import type { KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  indicadorLabel,
  type BaseIvaIndicador,
} from '../../utils/indicador-iva';

interface KpiPrimaryCardProps {
  label: string;
  value: string;
  icon: string;
  accent?: 'primary' | 'success' | 'warning' | 'info' | 'danger';
  /** Base imponible del monto mostrado (se agrega al label). */
  ivaBase?: BaseIvaIndicador;
  subtitle?: string;
  changePercent?: number | null;
  linkTo?: string;
  onClick?: () => void;
  embedded?: boolean;
  columnClass?: string;
}

const ACCENT_CLASS: Record<NonNullable<KpiPrimaryCardProps['accent']>, string> = {
  primary: 'dashboard-kpi-primary--primary',
  success: 'dashboard-kpi-primary--success',
  warning: 'dashboard-kpi-primary--warning',
  info: 'dashboard-kpi-primary--info',
  danger: 'dashboard-kpi-primary--danger',
};

function ChangeBadge({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) {
    return null;
  }

  const isPositive = value > 0;
  const isNegative = value < 0;
  const className = isPositive
    ? 'text-success'
    : isNegative
      ? 'text-danger'
      : 'text-muted';

  return (
    <span className={`dashboard-kpi-primary__change small ${className}`}>
      <i
        className={`bi ${isPositive ? 'bi-arrow-up-short' : isNegative ? 'bi-arrow-down-short' : 'bi-dash'} me-1`}
        aria-hidden
      />
      {isPositive ? '+' : ''}
      {value.toFixed(1)}% vs mes ant.
    </span>
  );
}

export function KpiPrimaryCard({
  label,
  value,
  icon,
  accent = 'primary',
  ivaBase,
  subtitle,
  changePercent,
  linkTo,
  onClick,
  embedded = false,
  columnClass = 'col-12 col-md-4 col-xl',
}: KpiPrimaryCardProps) {
  const isInteractive = Boolean(onClick);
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

  const content = (
    <article
      className={`dashboard-card dashboard-kpi-primary h-100 ${ACCENT_CLASS[accent]} ${
        linkTo ? 'dashboard-kpi-primary--link' : ''
      } ${isInteractive ? 'dashboard-kpi-primary--interactive' : ''} ${
        embedded ? 'dashboard-kpi-primary--embedded' : ''
      }`}
      onClick={linkTo ? undefined : onClick}
      onKeyDown={linkTo ? undefined : handleKeyDown}
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      aria-label={isInteractive ? `${displayLabel}: ${value}. Ver detalle` : undefined}
    >
      <div className={`card-body d-flex flex-column justify-content-between ${embedded ? 'p-3' : 'p-4'}`}>
        <div className="d-flex align-items-start justify-content-between gap-3">
          <span className="dashboard-kpi-primary__label">{displayLabel}</span>
          <span
            className={`dashboard-kpi-primary__icon dashboard-kpi-primary__icon--${accent}`}
            aria-hidden
          >
            <i className={`bi ${icon}`} />
          </span>
        </div>
        <div className="mt-3">
          <p className="dashboard-kpi-primary__value mb-1">{value}</p>
          {subtitle ? (
            <p className="dashboard-kpi-primary__subtitle text-muted small mb-1">
              {subtitle}
            </p>
          ) : null}
          <ChangeBadge value={changePercent} />
        </div>
      </div>
    </article>
  );

  if (embedded) {
    if (linkTo) {
      return (
        <Link to={linkTo} className="text-decoration-none d-block h-100">
          {content}
        </Link>
      );
    }

    return content;
  }

  if (linkTo) {
    return (
      <div className={columnClass}>
        <Link to={linkTo} className="text-decoration-none d-block h-100">
          {content}
        </Link>
      </div>
    );
  }

  return <div className={columnClass}>{content}</div>;
}
