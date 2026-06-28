import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { VentasTable } from '../components/ventas/VentasTable';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { useAuth } from '../context/AuthContext';
import { canWriteVentas } from '../lib/permissions';
import { ApiError } from '../services/api';
import { ventasService } from '../services/ventas.service';
import type { Venta } from '../types/venta';

export function VentasPage() {
  const { user } = useAuth();
  const canEdit = canWriteVentas(user?.rol);

  const [ventas, setVentas] = useState<Venta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadVentas = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await ventasService.list();
      setVentas(data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudieron cargar las ventas',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVentas();
  }, [loadVentas]);

  return (
    <>
      <PageHeader title="Ventas" description="Pedidos y ventas a clientes">
        {canEdit ? (
          <Link to="/ventas/nueva" className="btn btn-primary">
            <i className="bi bi-plus-lg me-2" />
            Nueva venta
          </Link>
        ) : null}
      </PageHeader>

      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      ) : (
        <VentasTable ventas={ventas} canEdit={canEdit} />
      )}
    </>
  );
}
