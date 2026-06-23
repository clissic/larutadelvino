import { type FormEvent, useEffect, useState } from 'react';
import type { Cliente, ClientePayload } from '../../services/clientes.service';

export interface ClienteFormValues {
  razonSocial: string;
  nombreComercial: string;
  rut: string;
  direccion: string;
  telefono: string;
  email: string;
  limiteCredito: string;
  observaciones: string;
}

const EMPTY_FORM: ClienteFormValues = {
  razonSocial: '',
  nombreComercial: '',
  rut: '',
  direccion: '',
  telefono: '',
  email: '',
  limiteCredito: '',
  observaciones: '',
};

function toFormValues(cliente?: Cliente | null): ClienteFormValues {
  if (!cliente) {
    return EMPTY_FORM;
  }

  return {
    razonSocial: cliente.razonSocial,
    nombreComercial: cliente.nombreComercial ?? '',
    rut: cliente.rut ?? '',
    direccion: cliente.direccion ?? '',
    telefono: cliente.telefono ?? '',
    email: cliente.email ?? '',
    limiteCredito:
      cliente.limiteCredito !== null ? String(cliente.limiteCredito) : '',
    observaciones: cliente.observaciones ?? '',
  };
}

function toPayload(values: ClienteFormValues): ClientePayload {
  return {
    razonSocial: values.razonSocial.trim(),
    nombreComercial: values.nombreComercial.trim() || undefined,
    rut: values.rut.trim() || undefined,
    direccion: values.direccion.trim() || undefined,
    telefono: values.telefono.trim() || undefined,
    email: values.email.trim() || undefined,
    limiteCredito: values.limiteCredito
      ? Number(values.limiteCredito)
      : undefined,
    observaciones: values.observaciones.trim() || undefined,
  };
}

interface ClienteFormModalProps {
  show: boolean;
  cliente?: Cliente | null;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (payload: ClientePayload) => Promise<void>;
}

export function ClienteFormModal({
  show,
  cliente,
  saving = false,
  onClose,
  onSubmit,
}: ClienteFormModalProps) {
  const [values, setValues] = useState<ClienteFormValues>(EMPTY_FORM);
  const isEditing = Boolean(cliente);

  useEffect(() => {
    if (show) {
      setValues(toFormValues(cliente));
    }
  }, [show, cliente]);

  if (!show) {
    return null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSubmit(toPayload(values));
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable">
          <div className="modal-content">
            <form onSubmit={handleSubmit}>
              <div className="modal-header">
                <h2 className="modal-title h5">
                  {isEditing ? 'Editar cliente' : 'Nuevo cliente'}
                </h2>
                <button
                  type="button"
                  className="btn-close"
                  onClick={onClose}
                  aria-label="Cerrar"
                />
              </div>

              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-md-8">
                    <label htmlFor="razonSocial" className="form-label">
                      Razón social
                    </label>
                    <input
                      id="razonSocial"
                      className="form-control"
                      value={values.razonSocial}
                      onChange={(e) =>
                        setValues((v) => ({
                          ...v,
                          razonSocial: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className="col-md-4">
                    <label htmlFor="rut" className="form-label">
                      RUT
                    </label>
                    <input
                      id="rut"
                      className="form-control"
                      value={values.rut}
                      onChange={(e) =>
                        setValues((v) => ({ ...v, rut: e.target.value }))
                      }
                    />
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="nombreComercial" className="form-label">
                      Nombre comercial
                    </label>
                    <input
                      id="nombreComercial"
                      className="form-control"
                      value={values.nombreComercial}
                      onChange={(e) =>
                        setValues((v) => ({
                          ...v,
                          nombreComercial: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="telefono" className="form-label">
                      Teléfono
                    </label>
                    <input
                      id="telefono"
                      type="tel"
                      className="form-control"
                      value={values.telefono}
                      onChange={(e) =>
                        setValues((v) => ({ ...v, telefono: e.target.value }))
                      }
                    />
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="email" className="form-label">
                      Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      className="form-control"
                      value={values.email}
                      onChange={(e) =>
                        setValues((v) => ({ ...v, email: e.target.value }))
                      }
                    />
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="limiteCredito" className="form-label">
                      Límite de crédito
                    </label>
                    <input
                      id="limiteCredito"
                      type="number"
                      min="0"
                      step="0.01"
                      className="form-control"
                      value={values.limiteCredito}
                      onChange={(e) =>
                        setValues((v) => ({
                          ...v,
                          limiteCredito: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="col-12">
                    <label htmlFor="direccion" className="form-label">
                      Dirección
                    </label>
                    <input
                      id="direccion"
                      className="form-control"
                      value={values.direccion}
                      onChange={(e) =>
                        setValues((v) => ({ ...v, direccion: e.target.value }))
                      }
                    />
                  </div>

                  <div className="col-12">
                    <label htmlFor="observaciones" className="form-label">
                      Observaciones
                    </label>
                    <textarea
                      id="observaciones"
                      className="form-control"
                      rows={3}
                      value={values.observaciones}
                      onChange={(e) =>
                        setValues((v) => ({
                          ...v,
                          observaciones: e.target.value,
                        }))
                      }
                    />
                  </div>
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
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  );
}
