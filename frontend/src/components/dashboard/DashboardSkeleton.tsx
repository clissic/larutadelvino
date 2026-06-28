function SkeletonBlock({
  className = '',
  style,
}: {
  className?: string;
  style?: import('react').CSSProperties;
}) {
  return (
    <div
      className={`dashboard-skeleton ${className}`.trim()}
      style={style}
      aria-hidden
    />
  );
}

function PrimaryKpiSkeleton() {
  return (
    <div className="col-12 col-md-4 col-xl">
      <div className="dashboard-card dashboard-kpi-primary dashboard-kpi-primary--skeleton h-100">
        <div className="card-body p-4">
          <div className="d-flex justify-content-between gap-3 mb-4">
            <SkeletonBlock className="rounded-2" style={{ width: '55%', height: '1rem' }} />
            <SkeletonBlock className="rounded-circle" style={{ width: '2.75rem', height: '2.75rem' }} />
          </div>
          <SkeletonBlock className="rounded-2" style={{ width: '70%', height: '2.25rem' }} />
          <SkeletonBlock className="rounded-2 mt-2" style={{ width: '50%', height: '0.875rem' }} />
        </div>
      </div>
    </div>
  );
}

function SecondaryKpiSkeleton({ tall = false }: { tall?: boolean }) {
  return (
    <div className="col">
      <div className="dashboard-card dashboard-kpi-secondary h-100">
        <div className="card-body p-3 p-md-4">
          <div className="d-flex align-items-center gap-2 mb-3">
            <SkeletonBlock className="rounded-2" style={{ width: '1.25rem', height: '1.25rem' }} />
            <SkeletonBlock className="rounded-2 flex-grow-1" style={{ height: '0.875rem' }} />
          </div>
          <SkeletonBlock className="rounded-2" style={{ width: '45%', height: '1.5rem' }} />
          {tall ? (
            <>
              <SkeletonBlock className="rounded-pill mt-3" style={{ width: '40%', height: '1.25rem' }} />
              <SkeletonBlock className="rounded-pill mt-3 w-100" style={{ height: '0.5rem' }} />
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ChartSkeleton({ tall = false }: { tall?: boolean }) {
  return (
    <div className="dashboard-card dashboard-chart-card h-100">
      <div className="card-body p-4">
        <SkeletonBlock className="rounded-2 mb-2" style={{ width: '40%', height: '1.125rem' }} />
        <SkeletonBlock
          className="rounded-3 w-100"
          style={{ height: tall ? '320px' : '280px' }}
        />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="dashboard-skeleton-layout" aria-busy="true" aria-label="Cargando dashboard">
      <div className="row g-3 g-lg-4 mb-4">
        <PrimaryKpiSkeleton />
        <PrimaryKpiSkeleton />
        <PrimaryKpiSkeleton />
        <PrimaryKpiSkeleton />
      </div>

      <div className="row row-cols-2 row-cols-lg-3 row-cols-xl-5 g-3 mb-4">
        {Array.from({ length: 5 }).map((_, index) => (
          <SecondaryKpiSkeleton key={`purchase-${index}`} />
        ))}
      </div>

      <div className="row row-cols-2 row-cols-lg-3 row-cols-xl-5 g-3 mb-4 mb-lg-5">
        <SecondaryKpiSkeleton />
        <SecondaryKpiSkeleton tall />
        <SecondaryKpiSkeleton />
        <SecondaryKpiSkeleton />
        <SecondaryKpiSkeleton />
      </div>

      <div className="row g-3 g-lg-4 mb-4">
        <div className="col-12">
          <ChartSkeleton />
        </div>
        <div className="col-12 col-lg-7">
          <ChartSkeleton />
        </div>
        <div className="col-12 col-lg-5">
          <ChartSkeleton />
        </div>
      </div>

      <div className="row g-3 g-lg-4">
        <div className="col-12 col-lg-7">
          <ChartSkeleton tall />
        </div>
        <div className="col-12 col-lg-5">
          <ChartSkeleton tall />
        </div>
      </div>
    </div>
  );
}
