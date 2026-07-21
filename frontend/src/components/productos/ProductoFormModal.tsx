import { type FormEvent, useEffect, useState } from 'react';
import type { Producto, ProductoPayload } from '../../services/productos.service';
import type { Categoria } from '../../services/categorias.service';
import type { Proveedor } from '../../services/proveedores.service';
import {
  EMBALAJE_OPTIONS,
  PRESENTACION_OPTIONS,
  type EmbalajeProducto,
  type PresentacionProducto,
} from '../../types/producto';
import { esPresentacionConEnvaseRetornable } from '../../utils/envase-producto';

export interface ProductoFormValues {
  codigo: string;
  linea: string;
  sigla: string;
  proveedorId: string;
  codigoBarra: string;
  descripcion: string;
  presentacion: PresentacionProducto;
  embalaje: EmbalajeProducto;
  precioCompra: string;
  precioVenta: string;
  precioDeposito: string;
  categoriaId: string;
  envaseRetornable: boolean;
  activo: boolean;
}

function resolveCategoriaId(
  categoriaId: string | null | undefined,
  categorias: Categoria[],
): string {
  if (categoriaId && categorias.some((categoria) => categoria.id === categoriaId)) {
    return categoriaId;
  }

  return categorias[0]?.id ?? '';
}

function resolveProveedorId(
  proveedorId: string | undefined,
  bodegas: Proveedor[],
): string {
  if (proveedorId && bodegas.some((bodega) => bodega.id === proveedorId)) {
    return proveedorId;
  }

  return bodegas[0]?.id ?? '';
}

function emptyForm(bodegas: Proveedor[], categorias: Categoria[]): ProductoFormValues {
  return {
    codigo: '',
    linea: '',
    sigla: '',
    proveedorId: bodegas[0]?.id ?? '',
    codigoBarra: '',
    descripcion: '',
    presentacion: 'BOT_750ML',
    embalaje: 'UNIDAD',
    precioCompra: '0',
    precioVenta: '0',
    precioDeposito: '0',
    categoriaId: categorias[0]?.id ?? '',
    envaseRetornable: true,
    activo: true,
  };
}

function toFormValues(
  producto: Producto | null | undefined,
  bodegas: Proveedor[],
  categorias: Categoria[],
): ProductoFormValues {
  if (!producto) {
    return emptyForm(bodegas, categorias);
  }

  return {
    codigo: producto.codigo,
    linea: producto.linea,
    sigla: producto.sigla,
    proveedorId: resolveProveedorId(producto.proveedorId, bodegas),
    codigoBarra: producto.codigoBarra ?? '',
    descripcion: producto.descripcion ?? '',
    presentacion: producto.presentacion,
    embalaje: producto.embalaje,
    precioCompra: String(producto.precioCompra),
    precioVenta: String(producto.precioVenta),
    precioDeposito: String(producto.precioDeposito ?? 0),
    categoriaId: resolveCategoriaId(producto.categoriaId, categorias),
    envaseRetornable: producto.envaseRetornable ?? true,
    activo: producto.activo,
  };
}

function toPayload(values: ProductoFormValues, categorias: Categoria[]): ProductoPayload {
  const categoria = categorias.find((item) => item.id === values.categoriaId);
  const esBotellas = categoria?.nombre === 'Botellas';
  const muestraEnvaseRetornable =
    !esBotellas && esPresentacionConEnvaseRetornable(values.presentacion);

  return {
    codigo: values.codigo.trim(),
    linea: values.linea.trim(),
    sigla: values.sigla.trim(),
    proveedorId: values.proveedorId,
    codigoBarra: values.codigoBarra.trim() || undefined,
    descripcion: values.descripcion.trim() || undefined,
    presentacion: values.presentacion,
    embalaje: values.embalaje,
    precioCompra: Number(values.precioCompra),
    precioVenta: Number(values.precioVenta),
    precioDeposito: esBotellas ? Number(values.precioDeposito) : undefined,
    categoriaId: values.categoriaId,
    envaseRetornable: muestraEnvaseRetornable ? values.envaseRetornable : true,
    activo: values.activo,
  };
}

interface ProductoFormModalProps {
  show: boolean;
  producto?: Producto | null;
  bodegas: Proveedor[];
  categorias: Categoria[];
  saving?: boolean;
  onClose: () => void;
  onSubmit: (payload: ProductoPayload) => Promise<void>;
}

export function ProductoFormModal({
  show,
  producto,
  bodegas,
  categorias,
  saving = false,
  onClose,
  onSubmit,
}: ProductoFormModalProps) {
  const [values, setValues] = useState<ProductoFormValues>(() =>
    emptyForm(bodegas, categorias),
  );
  const isEditing = Boolean(producto);
  const categoriaSeleccionada = categorias.find(
    (categoria) => categoria.id === values.categoriaId,
  );
  const esCategoriaBotellas = categoriaSeleccionada?.nombre === 'Botellas';
  const muestraEnvaseRetornable =
    !esCategoriaBotellas &&
    esPresentacionConEnvaseRetornable(values.presentacion);

  useEffect(() => {
    if (show) {
      setValues(toFormValues(producto, bodegas, categorias));
    }
  }, [show, producto, bodegas, categorias]);

  if (!show) {
    return null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSubmit(toPayload(values, categorias));
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg modal-dialog-scrollable modal-dialog-centered modal-fullscreen-lg-down">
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
                {bodegas.length === 0 ? (
                  <div className="alert alert-warning mb-0" role="alert">
                    No hay proveedores con clasificación Bodega. Creá uno en la
                    sección Proveedores antes de cargar productos.
                  </div>
                ) : categorias.length === 0 ? (
                  <div className="alert alert-warning mb-0" role="alert">
                    No hay categorías disponibles. Contactá al administrador del
                    sistema.
                  </div>
                ) : (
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
                        value={values.proveedorId}
                        onChange={(e) =>
                          setValues((v) => ({
                            ...v,
                            proveedorId: e.target.value,
                          }))
                        }
                        required
                      >
                        {bodegas.map((bodega) => (
                          <option key={bodega.id} value={bodega.id}>
                            {bodega.razonSocial}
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

                    <div className="col-md-4">
                      <label htmlFor="categoria" className="form-label">
                        Categoría
                      </label>
                      <select
                        id="categoria"
                        className="form-select"
                        value={values.categoriaId}
                        onChange={(e) =>
                          setValues((v) => ({
                            ...v,
                            categoriaId: e.target.value,
                          }))
                        }
                        required
                      >
                        {categorias.map((categoria) => (
                          <option key={categoria.id} value={categoria.id}>
                            {categoria.nombre}
                          </option>
                        ))}
                      </select>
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
                        Precio de compra (IVA inc.)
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
                        Precio de venta (IVA inc.)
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

                    {esCategoriaBotellas ? (
                      <div className="col-md-4">
                        <label htmlFor="precioDeposito" className="form-label">
                          Precio depósito
                        </label>
                        <input
                          id="precioDeposito"
                          type="number"
                          min="0"
                          step="0.01"
                          className="form-control"
                          value={values.precioDeposito}
                          onChange={(e) =>
                            setValues((v) => ({
                              ...v,
                              precioDeposito: e.target.value,
                            }))
                          }
                          required
                        />
                      </div>
                    ) : null}

                    <div className="col-md-4 d-flex align-items-end gap-4 flex-wrap">
                      {muestraEnvaseRetornable ? (
                        <div className="form-check form-switch">
                          <input
                            id="envaseRetornable"
                            className="form-check-input"
                            type="checkbox"
                            checked={values.envaseRetornable}
                            onChange={(e) =>
                              setValues((v) => ({
                                ...v,
                                envaseRetornable: e.target.checked,
                              }))
                            }
                          />
                          <label
                            className="form-check-label"
                            htmlFor="envaseRetornable"
                          >
                            Envase retornable
                          </label>
                        </div>
                      ) : null}
                      <div className="form-check form-switch">
                        <input
                          id="activo"
                          className="form-check-input"
                          type="checkbox"
                          checked={values.activo}
                          onChange={(e) =>
                            setValues((v) => ({
                              ...v,
                              activo: e.target.checked,
                            }))
                          }
                        />
                        <label className="form-check-label" htmlFor="activo">
                          Activo
                        </label>
                      </div>
                    </div>
                  </div>
                )}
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
                  disabled={saving || bodegas.length === 0 || categorias.length === 0}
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
