import type { ReactNode } from 'react';

interface DashboardSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function DashboardSection({
  title,
  description,
  children,
  className = '',
}: DashboardSectionProps) {
  return (
    <section className={`dashboard-section ${className}`.trim()}>
      <header className="dashboard-section__header mb-3">
        <h2 className="dashboard-section__title h6 text-uppercase mb-0">
          {title}
        </h2>
        {description ? (
          <p className="dashboard-section__description text-muted small mb-0 mt-1">
            {description}
          </p>
        ) : null}
      </header>
      {children}
    </section>
  );
}
