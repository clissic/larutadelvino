import { type FormEvent, useEffect, useState } from 'react';
import type { RolUsuario } from '../../lib/permissions';
import { ROL_USUARIO_LABELS } from '../../lib/permissions';
import type { Usuario, UsuarioPayload } from '../../services/usuarios.service';

export interface UsuarioFormValues {
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
  password: string;
  rol: RolUsuario;
  activo: boolean;
}

const EMPTY_FORM: UsuarioFormValues = {
  nombre: '',
  apellido: '',
  email: '',
  telefono: '',
  password: '',
  rol: 'USER',
  activo: true,
};

const ROL_OPTIONS: RolUsuario[] = ['ADMIN', 'DEV', 'USER', 'GUEST'];

function toFormValues(usuario?: Usuario | null): UsuarioFormValues {
  if (!usuario) {
    return EMPTY_FORM;
  }

  return {
    nombre: usuario.nombre,
    apellido: usuario.apellido,
    email: usuario.email,
    telefono: usuario.telefono ?? '',
    password: '',
    rol: usuario.rol,
    activo: usuario.activo,
  };
}

function toPayload(values: UsuarioFormValues, isEditing: boolean): UsuarioPayload {
  const payload: UsuarioPayload = {
    nombre: values.nombre.trim(),
    apellido: values.apellido.trim(),
    email: values.email.trim(),
    telefono: values.telefono.trim() || undefined,
    rol: values.rol,
  };

  if (isEditing) {
    payload.activo = values.activo;
  }

  if (!isEditing) {
    payload.password = values.password;
  } else if (values.password.trim()) {
    payload.password = values.password.trim();
  }

  return payload;
}

interface UsuarioFormModalProps {
  show: boolean;
  usuario?: Usuario | null;
  isSelf?: boolean;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (payload: UsuarioPayload) => Promise<void>;
}

export function UsuarioFormModal({
  show,
  usuario,
  isSelf = false,
  saving = false,
  onClose,
  onSubmit,
}: UsuarioFormModalProps) {
  const [values, setValues] = useState<UsuarioFormValues>(EMPTY_FORM);
  const isEditing = Boolean(usuario);

  useEffect(() => {
    if (show) {
      setValues(toFormValues(usuario));
    }
  }, [show, usuario]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    await onSubmit(toPayload(values, isEditing));
  }

  if (!show) {
    return null;
  }

  return (
    <>
      <div className="modal-backdrop fade show" />
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <form onSubmit={handleSubmit}>
              <div className="modal-header">
                <h5 className="modal-title">
                  {isEditing ? 'Editar usuario' : 'Nuevo usuario'}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={onClose}
                  disabled={saving}
                  aria-label="Cerrar"
                />
              </div>

              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label htmlFor="usuarioNombre" className="form-label">
                      Nombre
                    </label>
                    <input
                      id="usuarioNombre"
                      type="text"
                      className="form-control"
                      value={values.nombre}
                      onChange={(e) =>
                        setValues((current) => ({
                          ...current,
                          nombre: e.target.value,
                        }))
                      }
                      required
                      minLength={2}
                      disabled={saving}
                    />
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="usuarioApellido" className="form-label">
                      Apellido
                    </label>
                    <input
                      id="usuarioApellido"
                      type="text"
                      className="form-control"
                      value={values.apellido}
                      onChange={(e) =>
                        setValues((current) => ({
                          ...current,
                          apellido: e.target.value,
                        }))
                      }
                      required
                      minLength={2}
                      disabled={saving}
                    />
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="usuarioEmail" className="form-label">
                      Email
                    </label>
                    <input
                      id="usuarioEmail"
                      type="email"
                      className="form-control"
                      value={values.email}
                      onChange={(e) =>
                        setValues((current) => ({
                          ...current,
                          email: e.target.value,
                        }))
                      }
                      required
                      disabled={saving}
                    />
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="usuarioTelefono" className="form-label">
                      Teléfono
                    </label>
                    <input
                      id="usuarioTelefono"
                      type="tel"
                      className="form-control"
                      value={values.telefono}
                      onChange={(e) =>
                        setValues((current) => ({
                          ...current,
                          telefono: e.target.value,
                        }))
                      }
                      disabled={saving}
                    />
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="usuarioRol" className="form-label">
                      Rol
                    </label>
                    <select
                      id="usuarioRol"
                      className="form-select"
                      value={values.rol}
                      onChange={(e) =>
                        setValues((current) => ({
                          ...current,
                          rol: e.target.value as RolUsuario,
                        }))
                      }
                      disabled={saving || isSelf}
                      required
                    >
                      {ROL_OPTIONS.map((rol) => (
                        <option key={rol} value={rol}>
                          {ROL_USUARIO_LABELS[rol]}
                        </option>
                      ))}
                    </select>
                    {isSelf ? (
                      <small className="text-muted">
                        No podés cambiar tu propio rol.
                      </small>
                    ) : null}
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="usuarioPassword" className="form-label">
                      {isEditing ? 'Nueva contraseña' : 'Contraseña'}
                    </label>
                    <input
                      id="usuarioPassword"
                      type="password"
                      className="form-control"
                      value={values.password}
                      onChange={(e) =>
                        setValues((current) => ({
                          ...current,
                          password: e.target.value,
                        }))
                      }
                      required={!isEditing}
                      minLength={6}
                      disabled={saving}
                      placeholder={isEditing ? 'Dejar vacío para no cambiar' : ''}
                    />
                  </div>

                  {isEditing ? (
                    <div className="col-12">
                      <div className="form-check">
                        <input
                          id="usuarioActivo"
                          type="checkbox"
                          className="form-check-input"
                          checked={values.activo}
                          onChange={(e) =>
                            setValues((current) => ({
                              ...current,
                              activo: e.target.checked,
                            }))
                          }
                          disabled={saving || isSelf}
                        />
                        <label htmlFor="usuarioActivo" className="form-check-label">
                          Usuario activo
                        </label>
                        {isSelf ? (
                          <small className="d-block text-muted">
                            No podés desactivar tu propio usuario.
                          </small>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={onClose}
                  disabled={saving}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                        aria-hidden="true"
                      />
                      Guardando...
                    </>
                  ) : (
                    'Guardar'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
