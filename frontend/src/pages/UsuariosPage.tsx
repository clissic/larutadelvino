import { useCallback, useEffect, useState } from 'react';
import { UsuarioFormModal } from '../components/usuarios/UsuarioFormModal';
import { UsuariosTable } from '../components/usuarios/UsuariosTable';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import {
  usuariosService,
  type Usuario,
  type UsuarioPayload,
} from '../services/usuarios.service';

export function UsuariosPage({ embedded = false }: { embedded?: boolean }) {
  const { user } = useAuth();

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Usuario | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Usuario | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsuarios = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await usuariosService.list();
      setUsuarios(data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudieron cargar los usuarios',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsuarios();
  }, [loadUsuarios]);

  function openCreate() {
    setSelected(null);
    setModalOpen(true);
  }

  function openEdit(usuario: Usuario) {
    setSelected(usuario);
    setModalOpen(true);
  }

  async function handleSubmit(payload: UsuarioPayload) {
    setSaving(true);
    setError(null);

    try {
      if (selected) {
        await usuariosService.update(selected.id, payload);
      } else {
        if (!payload.password) {
          throw new Error('La contraseña es obligatoria');
        }

        await usuariosService.create({
          ...payload,
          password: payload.password,
        });
      }

      setModalOpen(false);
      setSelected(null);
      await loadUsuarios();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo guardar el usuario',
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
      await usuariosService.remove(deleteTarget.id);
      setDeleteTarget(null);
      await loadUsuarios();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo eliminar el usuario',
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      {!embedded ? (
        <PageHeader
          title="Usuarios"
          description="Administración de usuarios del sistema"
        >
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-2" />
            Nuevo usuario
          </button>
        </PageHeader>
      ) : (
        <div className="d-flex justify-content-end mb-3">
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-2" />
            Nuevo usuario
          </button>
        </div>
      )}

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
        <UsuariosTable
          usuarios={usuarios}
          currentUserId={user?.id}
          onEdit={openEdit}
          onDelete={setDeleteTarget}
        />
      )}

      <UsuarioFormModal
        show={modalOpen}
        usuario={selected}
        isSelf={selected?.id === user?.id}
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
          <div className="modal-backdrop fade show" />
          <div className="modal fade show d-block" tabIndex={-1} role="dialog">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Eliminar usuario</h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => !deleting && setDeleteTarget(null)}
                    disabled={deleting}
                    aria-label="Cerrar"
                  />
                </div>
                <div className="modal-body">
                  ¿Confirmás eliminar a{' '}
                  <strong>{deleteTarget.nombreCompleto}</strong>?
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
        </>
      ) : null}
    </>
  );
}
