import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ComprasTable } from '../components/compras/ComprasTable';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { useAuth } from '../context/AuthContext';
import { canWriteCatalogo } from '../lib/permissions';
import { ApiError } from '../services/api';
import { comprasService } from '../services/compras.service';
import type { Compra } from '../types/compra';
import { formatMoneda } from '../types/compra';

export function ComprasPage() {
  const { user } = useAuth();
  const canEdit = canWriteCatalogo(user?.rol);

  const [compras, setCompras] = useState<Compra[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Compra | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [anulandoId, setAnulandoId] = useState<string | null>(null);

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

  async function confirmDelete() {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);
    setError(null);

    try {
      await comprasService.remove(deleteTarget.id);
      setDeleteTarget(null);
      await loadCompras();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo eliminar la compra',
      );
    } finally {
      setDeleting(false);
    }
  }

  async function handleAnular(compra: Compra) {
    const mensaje = compra.esHistorica
      ? `¿Anular la compra histórica ${compra.numero}? Se revertirán los movimientos de stock asociados.`
      : `¿Anular la compra ${compra.numero}? Se revertirán stock y movimientos contables.`;

    if (!window.confirm(mensaje)) {
      return;
    }

    setAnulandoId(compra.id);
    setError(null);

    try {
      await comprasService.anular(compra.id);
      await loadCompras();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo anular la compra',
      );
    } finally {
      setAnulandoId(null);
    }
  }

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
        <ComprasTable
          compras={compras}
          canEdit={canEdit}
          onDelete={setDeleteTarget}
          onAnular={(compra) => void handleAnular(compra)}
          anulandoId={anulandoId}
        />
      )}

      {deleteTarget ? (
        <>
          <div className="modal fade show d-block" tabIndex={-1} role="dialog">
            <div className="modal-dialog">
              <div className="modal-content">
                <div className="modal-header">
                  <h2 className="modal-title h5">Eliminar compra</h2>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setDeleteTarget(null)}
                    disabled={deleting}
                  />
                </div>
                <div className="modal-body">
                  ¿Confirmás la eliminación del borrador{' '}
                  <strong>{deleteTarget.numero}</strong> (
                  {formatMoneda(deleteTarget.total)})? Esta acción no se puede
                  deshacer.
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setDeleteTarget(null)}
                    disabled={deleting}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => void confirmDelete()}
                    disabled={deleting}
                  >
                    {deleting ? 'Eliminando...' : 'Eliminar'}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" />
        </>
      ) : null}
    </>
  );
}
