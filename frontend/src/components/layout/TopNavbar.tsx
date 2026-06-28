import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ThemeToggle } from './ThemeToggle';

const SIDEBAR_OFFCANVAS_ID = 'app-sidebar-offcanvas';

export function TopNavbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="app-topbar border-bottom">
      <div className="d-flex align-items-center gap-3">
        <button
          type="button"
          className="btn btn-outline-secondary d-lg-none"
          data-bs-toggle="offcanvas"
          data-bs-target={`#${SIDEBAR_OFFCANVAS_ID}`}
          aria-controls={SIDEBAR_OFFCANVAS_ID}
          aria-label="Abrir menú"
        >
          <i className="bi bi-list fs-5" />
        </button>

        <div>
          <h1 className="app-topbar-title h5 mb-0">Sistema de gestión</h1>
          <p className="app-topbar-subtitle mb-0 d-none d-sm-block">
            Panel de administración
          </p>
        </div>
      </div>

      <div className="d-flex align-items-center gap-2">
        <ThemeToggle />

        <div className="dropdown">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2"
            data-bs-toggle="dropdown"
            aria-expanded="false"
            aria-label="Menú de usuario"
          >
            <i className="bi bi-person-circle fs-5" />
            <span className="d-none d-md-inline">
              {user?.nombreCompleto ?? user?.nombre ?? 'Usuario'}
            </span>
          </button>
          <ul className="dropdown-menu dropdown-menu-end">
            <li>
              <span className="dropdown-item-text">
                <strong>{user?.nombreCompleto ?? user?.nombre}</strong>
                <br />
                <small className="text-muted">{user?.email}</small>
              </span>
            </li>
            <li>
              <hr className="dropdown-divider" />
            </li>
            <li>
              <button
                type="button"
                className="dropdown-item text-danger"
                onClick={handleLogout}
              >
                <i className="bi bi-box-arrow-right me-2" />
                Cerrar sesión
              </button>
            </li>
          </ul>
        </div>
      </div>
    </header>
  );
}

export { SIDEBAR_OFFCANVAS_ID };
