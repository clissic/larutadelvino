import { NavLink, Outlet } from 'react-router-dom';
import { PageHeader } from '../components/ui/PagePlaceholder';

function tabClass({ isActive }: { isActive: boolean }) {
  return `nav-link${isActive ? ' active' : ''}`;
}

export function CajaPage() {
  return (
    <>
      <PageHeader
        title="Caja"
        description="Cobros, pagos, liquidez y reparto de ganancias"
      />

      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <NavLink to="/caja" end className={tabClass}>
            Resumen
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink to="/caja/cobranzas" className={tabClass}>
            Cobranzas
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink to="/caja/pagos" className={tabClass}>
            Pagos
          </NavLink>
        </li>
      </ul>

      <Outlet />
    </>
  );
}
