import type { ReactNode } from 'react';

interface PagePlaceholderProps {
  title: string;
  description: string;
  icon: string;
}

export function PagePlaceholder({
  title,
  description,
  icon,
}: PagePlaceholderProps) {
  return (
    <div className="page-placeholder">
      <div className="card border-0 shadow-sm">
        <div className="card-body p-4 p-md-5 text-center">
          <div className="page-placeholder-icon mb-3">
            <i className={`bi ${icon}`} aria-hidden="true" />
          </div>
          <h2 className="h3 mb-2">{title}</h2>
          <p className="text-muted mb-0">{description}</p>
        </div>
      </div>
    </div>
  );
}

interface PageHeaderProps {
  title: string;
  description?: string;
  children?: ReactNode;
}

export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-md-between gap-3 mb-4">
      <div>
        <h2 className="h4 mb-1">{title}</h2>
        {description ? <p className="text-muted mb-0">{description}</p> : null}
      </div>
      {children}
    </div>
  );
}
