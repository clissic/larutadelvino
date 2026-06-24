interface KpiPrimaryCardProps {
  label: string;
  value: string;
  icon: string;
  accent?: 'primary' | 'success' | 'warning';
}

const ACCENT_CLASS: Record<NonNullable<KpiPrimaryCardProps['accent']>, string> = {
  primary: 'dashboard-kpi-primary--primary',
  success: 'dashboard-kpi-primary--success',
  warning: 'dashboard-kpi-primary--warning',
};

export function KpiPrimaryCard({
  label,
  value,
  icon,
  accent = 'primary',
}: KpiPrimaryCardProps) {
  return (
    <div className="col-12 col-md-4">
      <article
        className={`dashboard-card dashboard-kpi-primary h-100 ${ACCENT_CLASS[accent]}`}
      >
        <div className="card-body d-flex flex-column justify-content-between p-4">
          <div className="d-flex align-items-start justify-content-between gap-3">
            <span className="dashboard-kpi-primary__label">{label}</span>
            <span
              className={`dashboard-kpi-primary__icon dashboard-kpi-primary__icon--${accent}`}
              aria-hidden
            >
              <i className={`bi ${icon}`} />
            </span>
          </div>
          <p className="dashboard-kpi-primary__value mb-0 mt-3">{value}</p>
        </div>
      </article>
    </div>
  );
}
