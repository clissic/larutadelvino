import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { canAccessDesarrollador } from '../lib/permissions';

export function DevRoute() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    );
  }

  if (!canAccessDesarrollador(user?.rol)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
