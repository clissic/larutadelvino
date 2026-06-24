import { type FormEvent, useEffect, useState } from 'react';
import type {
  Proveedor,
  ProveedorPayload,
} from '../../services/proveedores.service';
import {
  TIPO_PROVEEDOR_OPTIONS,
  type TipoProveedor,
} from '../../types/proveedor';

export interface ProveedorFormValues {
  razonSocial: string;
  rut: string;
  tipo: TipoProveedor;
  direccion: string;
  telefono: string;
  email: string;
}

const EMPTY_FORM: ProveedorFormValues = {
  razonSocial: '',
  rut: '',
  tipo: 'BODEGA',
  direccion: '',
  telefono: '',
  email: '',
};

function toFormValues(proveedor?: Proveedor | null): ProveedorFormValues {
  if (!proveedor) {
    return EMPTY_FORM;
  }

  return {
    razonSocial: proveedor.razonSocial,
    rut: proveedor.rut ?? '',
    tipo: proveedor.tipo,
    direccion: proveedor.direccion ?? '',
    telefono: proveedor.telefono ?? '',
    email: proveedor.email ?? '',
  };
}

function toPayload(values: ProveedorFormValues): ProveedorPayload {
  return {
    razonSocial: values.razonSocial.trim(),
    rut: values.rut.trim() || undefined,
    tipo: values.tipo,
    direccion: values.direccion.trim() || undefined,
    telefono: values.telefono.trim() || undefined,
    email: values.email.trim() || undefined,
  };
}

interface ProveedorFormModalProps {
  show: boolean;
  proveedor?: Proveedor | null;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (payload: ProveedorPayload) => Promise<void>;
}

export function ProveedorFormModal({
  show,
  proveedor,
  saving = false,
  onClose,
  onSubmit,
}: ProveedorFormModalProps) {
  const [values, setValues] = useState<ProveedorFormValues>(EMPTY_FORM);
  const isEditing = Boolean(proveedor);

  useEffect(() => {
    if (show) {
      setValues(toFormValues(proveedor));
    }
  }, [show, proveedor]);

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
                  {isEditing ? 'Editar proveedor' : 'Nuevo proveedor'}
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

                  <div className="col-md-4">
                    <label htmlFor="tipo" className="form-label">
                      Tipo
                    </label>
                    <select
                      id="tipo"
                      className="form-select"
                      value={values.tipo}
                      onChange={(e) =>
                        setValues((v) => ({
                          ...v,
                          tipo: e.target.value as TipoProveedor,
                        }))
                      }
                      required
                    >
                      {TIPO_PROVEEDOR_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-4">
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

                  <div className="col-md-4">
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
