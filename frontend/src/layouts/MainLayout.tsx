import { Outlet } from 'react-router-dom';
import { Sidebar } from '../components/layout/Sidebar';
import { SIDEBAR_OFFCANVAS_ID, TopNavbar } from '../components/layout/TopNavbar';

export function MainLayout() {
  return (
    <div className="app-layout">
      <Sidebar className="d-none d-lg-flex" />

      <div
        className="offcanvas offcanvas-lg offcanvas-start app-sidebar-offcanvas"
        tabIndex={-1}
        id={SIDEBAR_OFFCANVAS_ID}
        aria-labelledby={`${SIDEBAR_OFFCANVAS_ID}-label`}
      >
        <div className="offcanvas-header d-lg-none border-bottom">
          <h2 className="offcanvas-title h5 mb-0" id={`${SIDEBAR_OFFCANVAS_ID}-label`}>
            Menú
          </h2>
          <button
            type="button"
            className="btn-close"
            data-bs-dismiss="offcanvas"
            data-bs-target={`#${SIDEBAR_OFFCANVAS_ID}`}
            aria-label="Cerrar menú"
          />
        </div>
        <div className="offcanvas-body p-0">
          <Sidebar dismissOffcanvas />
        </div>
      </div>

      <div className="app-content">
        <TopNavbar />
        <main className="app-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
