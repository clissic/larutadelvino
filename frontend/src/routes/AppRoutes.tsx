import { Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { ClientesPage } from '../pages/ClientesPage';
import { CobranzasPage } from '../pages/CobranzasPage';
import { CompraFormPage } from '../pages/CompraFormPage';
import { ComprasPage } from '../pages/ComprasPage';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { ProductosPage } from '../pages/ProductosPage';
import { ProveedoresPage } from '../pages/ProveedoresPage';
import { StockPage } from '../pages/StockPage';
import { UsuariosPage } from '../pages/UsuariosPage';
import { VentaFormPage } from '../pages/VentaFormPage';
import { VentasPage } from '../pages/VentasPage';
import { ProtectedRoute } from './ProtectedRoute';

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
          <Route path="ventas" element={<VentasPage />} />
          <Route path="ventas/nueva" element={<VentaFormPage />} />
          <Route path="ventas/:id" element={<VentaFormPage />} />
          <Route path="stock" element={<StockPage />} />
          <Route path="cobranzas" element={<CobranzasPage />} />
          <Route path="usuarios" element={<UsuariosPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}
