import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ComprasTable } from '../components/compras/ComprasTable';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import { comprasService } from '../services/compras.service';
import type { Compra } from '../types/compra';

export function ComprasPage() {
  const { user } = useAuth();
  const canEdit = user?.rol === 'ADMIN' || user?.rol === 'DEPOSITO';

  const [compras, setCompras] = useState<Compra[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCompras = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await comprasService.list();
      setCompras(data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudieron cargar las compras',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCompras();
  }, [loadCompras]);

  return (
    <>
      <PageHeader
        title="Compras"
        description="Órdenes de compra a proveedores"
      >
        {canEdit ? (
          <Link to="/compras/nueva" className="btn btn-primary">
            <i className="bi bi-plus-lg me-2" />
            Nueva compra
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
        <ComprasTable compras={compras} canEdit={canEdit} />
      )}
    </>
  );
}
