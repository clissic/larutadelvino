import { useCallback, useEffect, useState } from 'react';
import { ProveedorFormModal } from '../components/proveedores/ProveedorFormModal';
import { ProveedoresTable } from '../components/proveedores/ProveedoresTable';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import {
  proveedoresService,
  type Proveedor,
  type ProveedorPayload,
} from '../services/proveedores.service';

export function ProveedoresPage() {
  const { user } = useAuth();
  const canEdit = user?.rol === 'ADMIN' || user?.rol === 'DEPOSITO';

  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Proveedor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Proveedor | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProveedores = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await proveedoresService.list();
      setProveedores(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudieron cargar los proveedores',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProveedores();
  }, [loadProveedores]);

  function openCreate() {
    setSelected(null);
    setModalOpen(true);
  }

  function openEdit(proveedor: Proveedor) {
    setSelected(proveedor);
    setModalOpen(true);
  }

  async function handleSubmit(payload: ProveedorPayload) {
    setSaving(true);
    setError(null);

    try {
      if (selected) {
        await proveedoresService.update(selected.id, payload);
      } else {
        await proveedoresService.create(payload);
      }

      setModalOpen(false);
      setSelected(null);
      await loadProveedores();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo guardar el proveedor',
      );
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);
    setError(null);

    try {
      await proveedoresService.remove(deleteTarget.id);
      setDeleteTarget(null);
      await loadProveedores();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo eliminar el proveedor',
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader title="Proveedores" description="Gestión de proveedores">
        {canEdit ? (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-2" />
            Nuevo proveedor
          </button>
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
        <ProveedoresTable
          proveedores={proveedores}
          canEdit={canEdit}
          onEdit={openEdit}
          onDelete={setDeleteTarget}
        />
      )}

      <ProveedorFormModal
        show={modalOpen}
        proveedor={selected}
        saving={saving}
        onClose={() => {
          if (!saving) {
            setModalOpen(false);
            setSelected(null);
          }
        }}
        onSubmit={handleSubmit}
      />

      {deleteTarget ? (
        <>
          <div className="modal fade show d-block" tabIndex={-1} role="dialog">
            <div className="modal-dialog">
              <div className="modal-content">
                <div className="modal-header">
                  <h2 className="modal-title h5">Eliminar proveedor</h2>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setDeleteTarget(null)}
                    disabled={deleting}
                  />
                </div>
                <div className="modal-body">
                  ¿Confirmás la eliminación de{' '}
                  <strong>{deleteTarget.razonSocial}</strong>? Esta acción es un
                  borrado lógico.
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
