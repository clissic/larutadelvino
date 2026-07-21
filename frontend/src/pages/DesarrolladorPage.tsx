import { useState } from 'react';
import { ActividadLogTab } from '../components/desarrollador/ActividadLogTab';
import { DocumentacionTab } from '../components/desarrollador/DocumentacionTab';
import { UsuariosPage } from './UsuariosPage';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { ApiError } from '../services/api';
import {
  DEV_RESET_MODULOS,
  devService,
  type DevResetModulo,
} from '../services/dev.service';

type DesarrolladorTab = 'usuarios' | 'actividad' | 'documentacion' | 'reset';

export function DesarrolladorPage() {
  const [activeTab, setActiveTab] = useState<DesarrolladorTab>('usuarios');
  const [modulos, setModulos] = useState<DevResetModulo[]>([]);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);

  function toggleModulo(id: DevResetModulo) {
    setModulos((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function openResetModal() {
    if (modulos.length === 0) {
      setResetError('Seleccioná al menos un módulo para reiniciar.');
      return;
    }
    setResetError(null);
    setResetSuccess(null);
    setConfirmText('');
    setResetModalOpen(true);
  }

  async function handleReset() {
    if (confirmText !== 'confirmar') {
      return;
    }

    setResetting(true);
    setResetError(null);
    setResetSuccess(null);

    try {
      const result = await devService.reset({
        modulos,
        confirmacion: 'confirmar',
      });
      setResetModalOpen(false);
      setModulos([]);
      setConfirmText('');
      setResetSuccess(result.message);
    } catch (err) {
      setResetError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo reiniciar el sistema',
      );
    } finally {
      setResetting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Desarrollador"
        description="Herramientas de administración avanzada"
      />

      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'usuarios' ? 'active' : ''}`}
            onClick={() => setActiveTab('usuarios')}
          >
            Usuarios
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'actividad' ? 'active' : ''}`}
            onClick={() => setActiveTab('actividad')}
          >
            Actividad
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'documentacion' ? 'active' : ''}`}
            onClick={() => setActiveTab('documentacion')}
          >
            Documentación
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'reset' ? 'active' : ''}`}
            onClick={() => setActiveTab('reset')}
          >
            Reiniciar sistema
          </button>
        </li>
      </ul>

      {activeTab === 'usuarios' ? (
        <UsuariosPage embedded />
      ) : activeTab === 'actividad' ? (
        <ActividadLogTab />
      ) : activeTab === 'documentacion' ? (
        <DocumentacionTab />
      ) : (
        <>
          {resetError ? (
            <div className="alert alert-danger" role="alert">
              {resetError}
            </div>
          ) : null}

          {resetSuccess ? (
            <div className="alert alert-success" role="alert">
              {resetSuccess}
            </div>
          ) : null}

          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <div className="alert alert-warning">
                <i className="bi bi-exclamation-triangle me-2" />
                Esta acción elimina datos transaccionales de forma irreversible.
                Solo disponible en entornos de desarrollo.
              </div>

              <p className="text-muted">
                Seleccioná los módulos que querés reiniciar. Los maestros no
                seleccionados se conservan.
              </p>

              <div className="row g-2 mb-4">
                {DEV_RESET_MODULOS.map((modulo) => (
                  <div key={modulo.id} className="col-md-6 col-lg-4">
                    <div className="form-check">
                      <input
                        id={`modulo-${modulo.id}`}
                        type="checkbox"
                        className="form-check-input"
                        checked={modulos.includes(modulo.id)}
                        onChange={() => toggleModulo(modulo.id)}
                      />
                      <label
                        htmlFor={`modulo-${modulo.id}`}
                        className={`form-check-label${modulo.id === 'productos' ? ' text-danger fw-semibold' : ''}`}
                      >
                        {modulo.label}
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="btn btn-danger"
                onClick={openResetModal}
                disabled={modulos.length === 0}
              >
                <i className="bi bi-arrow-counterclockwise me-2" />
                Reiniciar módulos seleccionados
              </button>
            </div>
          </div>
        </>
      )}

      {resetModalOpen ? (
        <>
          <div className="modal-backdrop fade show" />
          <div className="modal fade show d-block" tabIndex={-1} role="dialog">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Confirmar reinicio</h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => !resetting && setResetModalOpen(false)}
                    disabled={resetting}
                    aria-label="Cerrar"
                  />
                </div>
                <div className="modal-body">
                  <p>
                    Vas a eliminar datos de:{' '}
                    <strong>
                      {modulos
                        .map(
                          (id) =>
                            DEV_RESET_MODULOS.find((m) => m.id === id)?.label ??
                            id,
                        )
                        .join(', ')}
                    </strong>
                    .
                  </p>
                  <p className="text-danger fw-semibold">
                    Esta acción no se puede deshacer.
                  </p>
                  <label htmlFor="confirm-reset" className="form-label">
                    Escribí <strong>confirmar</strong> para continuar
                  </label>
                  <input
                    id="confirm-reset"
                    type="text"
                    className="form-control"
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    disabled={resetting}
                    autoComplete="off"
                  />
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setResetModalOpen(false)}
                    disabled={resetting}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => void handleReset()}
                    disabled={resetting || confirmText !== 'confirmar'}
                  >
                    {resetting ? 'Reiniciando...' : 'Reiniciar'}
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
