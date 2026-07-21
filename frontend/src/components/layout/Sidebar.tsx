import { NavLink } from 'react-router-dom';
import { NAV_ITEMS } from '../../config/navigation';
import { useAuth } from '../../context/AuthContext';
import { canAccessDesarrollador, canManageUsuarios } from '../../lib/permissions';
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
  const { user } = useAuth();
  const navItems = NAV_ITEMS.filter((item) => {
    if (item.devOnly && !canAccessDesarrollador(user?.rol)) {
      return false;
    }
    if (item.adminOnly && !canManageUsuarios(user?.rol)) {
      return false;
    }
    return true;
  });

  return (
    <aside className={`app-sidebar ${className}`.trim()}>
      <div className="app-sidebar-brand">
        <i className="bi bi-signpost-2 text-danger" aria-hidden="true" />
        <div>
          <span className="app-sidebar-title">Gestión comercial</span>
          <small className="app-sidebar-subtitle">Distribuidora</small>
        </div>
      </div>

      <nav className="app-sidebar-nav" aria-label="Menú principal">
        <ul className="nav nav-pills flex-column gap-1">
          {navItems.map((item) => (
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
