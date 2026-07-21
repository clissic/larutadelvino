import { Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { ClientesPage } from '../pages/ClientesPage';
import { CajaPage } from '../pages/CajaPage';
import { CajaCobranzasTab } from '../components/caja/CajaCobranzasTab';
import { CajaPagosTab } from '../components/caja/CajaPagosTab';
import { CajaResumenTab } from '../components/caja/CajaResumenTab';
import { CompraFormPage } from '../pages/CompraFormPage';
import { ComprasPage } from '../pages/ComprasPage';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { NotaCreditoEnvasesFormPage } from '../pages/NotaCreditoEnvasesFormPage';
import { NotaCreditoNuevaPage } from '../pages/NotaCreditoNuevaPage';
import { NotasCreditoPage } from '../pages/NotasCreditoPage';
import { ProductosPage } from '../pages/ProductosPage';
import { ProveedoresPage } from '../pages/ProveedoresPage';
import { StockPage } from '../pages/StockPage';
import { UsuariosPage } from '../pages/UsuariosPage';
import { VentaFormPage } from '../pages/VentaFormPage';
import { VentasPage } from '../pages/VentasPage';
import { ProtectedRoute } from './ProtectedRoute';
import { AdminRoute } from './AdminRoute';
import { DevRoute } from './DevRoute';
import { DesarrolladorPage } from '../pages/DesarrolladorPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="productos" element={<ProductosPage />} />
          <Route path="clientes" element={<ClientesPage />} />
          <Route path="proveedores" element={<ProveedoresPage />} />
          <Route path="compras" element={<ComprasPage />} />
          <Route path="compras/nueva" element={<CompraFormPage />} />
          <Route path="compras/:id" element={<CompraFormPage />} />
          <Route path="notas-credito" element={<NotasCreditoPage />} />
          <Route path="notas-credito/nueva" element={<NotaCreditoNuevaPage />} />
          <Route
            path="notas-credito/envases/nueva"
            element={<Navigate to="/notas-credito/nueva" replace />}
          />
          <Route
            path="notas-credito/envases/:id"
            element={<NotaCreditoEnvasesFormPage />}
          />
          <Route path="ventas" element={<VentasPage />} />
          <Route path="ventas/nueva" element={<VentaFormPage />} />
          <Route path="ventas/:id" element={<VentaFormPage />} />
          <Route path="stock" element={<StockPage />} />
          <Route path="caja" element={<CajaPage />}>
            <Route index element={<CajaResumenTab />} />
            <Route path="cobranzas" element={<CajaCobranzasTab />} />
            <Route path="pagos" element={<CajaPagosTab />} />
          </Route>
          <Route path="cobranzas" element={<Navigate to="/caja/cobranzas" replace />} />
          <Route element={<AdminRoute />}>
            <Route path="usuarios" element={<UsuariosPage />} />
          </Route>
          <Route element={<DevRoute />}>
            <Route path="desarrollador/*" element={<DesarrolladorPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}
