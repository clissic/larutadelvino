import { NavLink } from 'react-router-dom';
import { NAV_ITEMS } from '../../config/navigation';
import { SIDEBAR_OFFCANVAS_ID } from './TopNavbar';

interface SidebarProps {
  className?: string;
  /** Solo en el menú móvil (offcanvas): cierra el panel al navegar */
  dismissOffcanvas?: boolean;
}

function closeMobileSidebar() {
  const root = document.getElementById(SIDEBAR_OFFCANVAS_ID);
  const Offcanvas = window.bootstrap?.Offcanvas;
  if (!root || !Offcanvas) return;
  Offcanvas.getOrCreateInstance(root).hide();
}

export function Sidebar({ className = '', dismissOffcanvas = false }: SidebarProps) {
  return (
    <aside className={`app-sidebar ${className}`.trim()}>
      <div className="app-sidebar-brand">
        <i className="bi bi-signpost-2 text-danger" aria-hidden="true" />
        <div>
          <span className="app-sidebar-title">La Ruta del Vino</span>
          <small className="app-sidebar-subtitle">Distribuidora</small>
        </div>
      </div>

      <nav className="app-sidebar-nav" aria-label="Menú principal">
        <ul className="nav nav-pills flex-column gap-1">
          {NAV_ITEMS.map((item) => (
            <li key={item.path} className="nav-item">
              <NavLink
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `nav-link d-flex align-items-center gap-2${isActive ? ' active' : ''}`
                }
                onClick={dismissOffcanvas ? closeMobileSidebar : undefined}
              >
                <i className={`bi ${item.icon}`} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
