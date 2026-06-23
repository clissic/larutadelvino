import { type FormEvent, useEffect, useState } from 'react';
import type { Producto, ProductoPayload } from '../../services/productos.service';
import {
  BODEGA_OPTIONS,
  EMBALAJE_OPTIONS,
  PRESENTACION_OPTIONS,
  type BodegaProducto,
  type EmbalajeProducto,
  type PresentacionProducto,
} from '../../types/producto';

export interface ProductoFormValues {
  codigo: string;
  linea: string;
  sigla: string;
  bodega: BodegaProducto;
  codigoBarra: string;
  descripcion: string;
  presentacion: PresentacionProducto;
  embalaje: EmbalajeProducto;
  precioCompra: string;
  precioVenta: string;
  activo: boolean;
}

const EMPTY_FORM: ProductoFormValues = {
  codigo: '',
  linea: '',
  sigla: '',
  bodega: 'VUDU',
  codigoBarra: '',
  descripcion: '',
  presentacion: 'BOT_750ML',
  embalaje: 'UNIDAD',
  precioCompra: '0',
  precioVenta: '0',
  activo: true,
};

function toFormValues(producto?: Producto | null): ProductoFormValues {
  if (!producto) {
    return EMPTY_FORM;
  }

  return {
    codigo: producto.codigo,
    linea: producto.linea,
    sigla: producto.sigla,
    bodega: producto.bodega,
    codigoBarra: producto.codigoBarra ?? '',
    descripcion: producto.descripcion ?? '',
    presentacion: producto.presentacion,
    embalaje: producto.embalaje,
    precioCompra: String(producto.precioCompra),
    precioVenta: String(producto.precioVenta),
    activo: producto.activo,
  };
}

function toPayload(values: ProductoFormValues): ProductoPayload {
  return {
    codigo: values.codigo.trim(),
    linea: values.linea.trim(),
    sigla: values.sigla.trim(),
    bodega: values.bodega,
    codigoBarra: values.codigoBarra.trim() || undefined,
    descripcion: values.descripcion.trim() || undefined,
    presentacion: values.presentacion,
    embalaje: values.embalaje,
    precioCompra: Number(values.precioCompra),
    precioVenta: Number(values.precioVenta),
    activo: values.activo,
  };
}

interface ProductoFormModalProps {
  show: boolean;
  producto?: Producto | null;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (payload: ProductoPayload) => Promise<void>;
}

export function ProductoFormModal({
  show,
  producto,
  saving = false,
  onClose,
  onSubmit,
}: ProductoFormModalProps) {
  const [values, setValues] = useState<ProductoFormValues>(EMPTY_FORM);
  const isEditing = Boolean(producto);

  useEffect(() => {
    if (show) {
      setValues(toFormValues(producto));
    }
  }, [show, producto]);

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
                  {isEditing ? 'Editar producto' : 'Nuevo producto'}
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
                  <div className="col-md-4">
                    <label htmlFor="codigo" className="form-label">
                      Código interno
                    </label>
                    <input
                      id="codigo"
                      className="form-control"
                      value={values.codigo}
                      onChange={(e) =>
                        setValues((v) => ({ ...v, codigo: e.target.value }))
                      }
                      required
                    />
                  </div>

                  <div className="col-md-4">
                    <label htmlFor="linea" className="form-label">
                      Línea
                    </label>
                    <input
                      id="linea"
                      className="form-control"
                      value={values.linea}
                      onChange={(e) =>
                        setValues((v) => ({ ...v, linea: e.target.value }))
                      }
                      required
                    />
                  </div>

                  <div className="col-md-4">
                    <label htmlFor="bodega" className="form-label">
                      Bodega
                    </label>
                    <select
                      id="bodega"
                      className="form-select"
                      value={values.bodega}
                      onChange={(e) =>
                        setValues((v) => ({
                          ...v,
                          bodega: e.target.value as BodegaProducto,
                        }))
                      }
                      required
                    >
                      {BODEGA_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-4">
                    <label htmlFor="sigla" className="form-label">
                      Sigla
                    </label>
                    <input
                      id="sigla"
                      className="form-control"
                      value={values.sigla}
                      onChange={(e) =>
                        setValues((v) => ({ ...v, sigla: e.target.value }))
                      }
                      required
                    />
                  </div>

                  <div className="col-md-4">
                    <label htmlFor="codigoBarra" className="form-label">
                      Cód. barra
                    </label>
                    <input
                      id="codigoBarra"
                      className="form-control"
                      value={values.codigoBarra}
                      onChange={(e) =>
                        setValues((v) => ({
                          ...v,
                          codigoBarra: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="col-md-4">
                    <label htmlFor="descripcion" className="form-label">
                      Descripción
                    </label>
                    <input
                      id="descripcion"
                      className="form-control"
                      value={values.descripcion}
                      onChange={(e) =>
                        setValues((v) => ({
                          ...v,
                          descripcion: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="presentacion" className="form-label">
                      Presentación
                    </label>
                    <select
                      id="presentacion"
                      className="form-select"
                      value={values.presentacion}
                      onChange={(e) =>
                        setValues((v) => ({
                          ...v,
                          presentacion: e.target
                            .value as PresentacionProducto,
                        }))
                      }
                      required
                    >
                      {PRESENTACION_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="embalaje" className="form-label">
                      Embalaje
                    </label>
                    <select
                      id="embalaje"
                      className="form-select"
                      value={values.embalaje}
                      onChange={(e) =>
                        setValues((v) => ({
                          ...v,
                          embalaje: e.target.value as EmbalajeProducto,
                        }))
                      }
                      required
                    >
                      {EMBALAJE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-4">
                    <label htmlFor="precioCompra" className="form-label">
                      Precio de compra
                    </label>
                    <input
                      id="precioCompra"
                      type="number"
                      min="0"
                      step="0.01"
                      className="form-control"
                      value={values.precioCompra}
                      onChange={(e) =>
                        setValues((v) => ({
                          ...v,
                          precioCompra: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className="col-md-4">
                    <label htmlFor="precioVenta" className="form-label">
                      Precio de venta
                    </label>
                    <input
                      id="precioVenta"
                      type="number"
                      min="0"
                      step="0.01"
                      className="form-control"
                      value={values.precioVenta}
                      onChange={(e) =>
                        setValues((v) => ({
                          ...v,
                          precioVenta: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className="col-md-4 d-flex align-items-end">
                    <div className="form-check form-switch">
                      <input
                        id="activo"
                        className="form-check-input"
                        type="checkbox"
                        checked={values.activo}
                        onChange={(e) =>
                          setValues((v) => ({ ...v, activo: e.target.checked }))
                        }
                      />
                      <label className="form-check-label" htmlFor="activo">
                        Activo
                      </label>
                    </div>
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
