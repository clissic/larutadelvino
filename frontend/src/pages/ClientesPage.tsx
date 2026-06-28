import { useCallback, useEffect, useState } from 'react';
import { ClienteFormModal } from '../components/clientes/ClienteFormModal';
import { ClientesTable } from '../components/clientes/ClientesTable';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { useAuth } from '../context/AuthContext';
import { canWriteCatalogo } from '../lib/permissions';
import { ApiError } from '../services/api';
import {
  clientesService,
  type Cliente,
  type ClientePayload,
} from '../services/clientes.service';

export function ClientesPage() {
  const { user } = useAuth();
  const canEdit = canWriteCatalogo(user?.rol);

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Cliente | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Cliente | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadClientes = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await clientesService.list();
      setClientes(data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudieron cargar los clientes',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadClientes();
  }, [loadClientes]);

  function openCreate() {
    setSelected(null);
    setModalOpen(true);
  }

  function openEdit(cliente: Cliente) {
    setSelected(cliente);
    setModalOpen(true);
  }

  async function handleSubmit(payload: ClientePayload) {
    setSaving(true);
    setError(null);

    try {
      if (selected) {
        await clientesService.update(selected.id, payload);
      } else {
        await clientesService.create(payload);
      }

      setModalOpen(false);
      setSelected(null);
      await loadClientes();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo guardar el cliente',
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
      await clientesService.remove(deleteTarget.id);
      setDeleteTarget(null);
      await loadClientes();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo eliminar el cliente',
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader title="Clientes" description="Gestión de clientes">
        {canEdit ? (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-2" />
            Nuevo cliente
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
        <ClientesTable
          clientes={clientes}
          canEdit={canEdit}
          onEdit={openEdit}
          onDelete={setDeleteTarget}
        />
      )}

      <ClienteFormModal
        show={modalOpen}
        cliente={selected}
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
                  <h2 className="modal-title h5">Eliminar cliente</h2>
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
