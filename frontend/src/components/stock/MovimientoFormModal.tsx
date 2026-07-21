import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import type { Producto } from '../../services/productos.service';
import type { MovimientoPayload, MovimientoStockItem, TipoMovimientoStock, UbicacionOption } from '../../types/stock';
import { TIPO_MOVIMIENTO_OPTIONS, cantidadFormDesdeMovimiento } from '../../types/stock';
import { formatProductoOption } from '../../types/producto';
import {
  parseCantidadEntera,
  sanitizeCantidadEntera,
  sanitizeCantidadEnteraSigned,
} from '../../utils/cantidad';

interface LineaMovimiento {
  key: string;
  productoId: string;
  cantidad: string;
}

interface MovimientoFormModalProps {
  show: boolean;
  productos: Producto[];
  ubicaciones: UbicacionOption[];
  saving?: boolean;
  movementToEdit?: MovimientoStockItem | null;
  onClose: () => void;
  onSubmit: (payloads: MovimientoPayload[]) => Promise<void>;
  onSubmitEdit?: (id: string, payload: MovimientoPayload) => Promise<void>;
}

function emptyLinea(productoId = ''): LineaMovimiento {
  return {
    key: crypto.randomUUID(),
    productoId,
    cantidad: '',
  };
}

function cantidadLabel(tipo: TipoMovimientoStock): string {
  if (tipo === 'INVENTARIO') {
    return 'Contada';
  }
  return 'Cantidad';
}

function cantidadHelp(tipo: TipoMovimientoStock): string {
  switch (tipo) {
    case 'COMPRA':
      return 'Ingreso: valor positivo por línea.';
    case 'VENTA':
      return 'Egreso: ingresá la cantidad a descontar por producto.';
    case 'AJUSTE':
      return 'Positivo suma stock, negativo resta stock. Motivo obligatorio.';
    case 'INVENTARIO':
      return 'Cantidad física contada. Se registrará la diferencia respecto al stock actual.';
    default:
      return '';
  }
}

export function MovimientoFormModal({
  show,
  productos,
  ubicaciones,
  saving = false,
  movementToEdit = null,
  onClose,
  onSubmit,
  onSubmitEdit,
}: MovimientoFormModalProps) {
  const isEditMode = movementToEdit !== null;
  const [tipo, setTipo] = useState<TipoMovimientoStock>('COMPRA');
  const [ubicacionId, setUbicacionId] = useState('');
  const [lineas, setLineas] = useState<LineaMovimiento[]>([emptyLinea()]);
  const [motivo, setMotivo] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const productosIdsEnLineas = useMemo(
    () => new Set(lineas.map((linea) => linea.productoId).filter(Boolean)),
    [lineas],
  );

  const productosParaNuevaLinea = useMemo(
    () => productos.filter((producto) => !productosIdsEnLineas.has(producto.id)),
    [productos, productosIdsEnLineas],
  );

  const getProductosParaLinea = useCallback(
    (lineaKey: string) => {
      const lineaActual = lineas.find((linea) => linea.key === lineaKey);
      const idsEnOtrasLineas = new Set(
        lineas
          .filter((linea) => linea.key !== lineaKey && linea.productoId)
          .map((linea) => linea.productoId),
      );

      return productos.filter(
        (producto) =>
          !idsEnOtrasLineas.has(producto.id) ||
          producto.id === lineaActual?.productoId,
      );
    },
    [lineas, productos],
  );

  useEffect(() => {
    if (!show) {
      return;
    }

    if (movementToEdit) {
      const tipoMovimiento = movementToEdit.tipo as TipoMovimientoStock;
      setTipo(tipoMovimiento);
      setUbicacionId(movementToEdit.ubicacionId);
      setLineas([
        {
          key: movementToEdit.id,
          productoId: movementToEdit.productoId,
          cantidad: cantidadFormDesdeMovimiento(movementToEdit),
        },
      ]);
      setMotivo(movementToEdit.motivo ?? '');
      setFormError(null);
      return;
    }

    setTipo('COMPRA');
    setUbicacionId(ubicaciones[0]?.id ?? '');
    setLineas([emptyLinea(productos[0]?.id ?? '')]);
    setMotivo('');
    setFormError(null);
  }, [show, movementToEdit, productos, ubicaciones]);

  if (!show) {
    return null;
  }

  function updateLinea(
    key: string,
    patch: Partial<Pick<LineaMovimiento, 'productoId' | 'cantidad'>>,
  ) {
    setLineas((current) =>
      current.map((linea) =>
        linea.key === key ? { ...linea, ...patch } : linea,
      ),
    );
  }

  function addLinea() {
    const producto = productosParaNuevaLinea[0];
    if (!producto) {
      return;
    }
    setLineas((current) => [...current, emptyLinea(producto.id)]);
  }

  function removeLinea(key: string) {
    setLineas((current) =>
      current.length > 1 ? current.filter((linea) => linea.key !== key) : current,
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const lineasValidas = lineas.filter(
      (linea) => linea.productoId && linea.cantidad.trim() !== '',
    );

    if (lineasValidas.length === 0) {
      setFormError('Agregá al menos un producto con cantidad.');
      return;
    }

    if (tipo === 'AJUSTE' && !motivo.trim()) {
      setFormError('El motivo es obligatorio para ajustes.');
      return;
    }

    const payloads: MovimientoPayload[] = [];

    for (const linea of lineasValidas) {
      const base: MovimientoPayload = {
        productoId: linea.productoId,
        ubicacionId,
        tipo,
        motivo: motivo.trim() || undefined,
      };

      if (tipo === 'INVENTARIO') {
        base.cantidadContada = parseCantidadEntera(linea.cantidad);
      } else if (tipo === 'AJUSTE') {
        const cantidad = Number.parseInt(linea.cantidad, 10);
        if (!Number.isFinite(cantidad) || cantidad === 0) {
          setFormError('Cada ajuste debe tener una cantidad distinta de cero.');
          return;
        }
        base.cantidad = cantidad;
      } else {
        const cantidad = parseCantidadEntera(linea.cantidad);
        if (cantidad <= 0) {
          setFormError('Cada línea debe tener cantidad mayor a cero.');
          return;
        }
        base.cantidad = cantidad;
      }

      payloads.push(base);
    }

    if (isEditMode && movementToEdit && onSubmitEdit) {
      await onSubmitEdit(movementToEdit.id, payloads[0]);
      return;
    }

    await onSubmit(payloads);
  }

  const esInventario = tipo === 'INVENTARIO';
  const cantidadSigned = tipo === 'AJUSTE';
  const requiereMotivo = tipo === 'AJUSTE';
  const cantidadColumnLabel = cantidadLabel(tipo);
  const lineasConDatos = lineas.filter(
    (linea) => linea.productoId && linea.cantidad.trim() !== '',
  ).length;
  const submitLabel = isEditMode
    ? saving
      ? 'Guardando...'
      : 'Guardar cambios'
    : lineasConDatos > 1
      ? `Registrar ${lineasConDatos} movimientos`
      : 'Registrar movimiento';

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-xl modal-dialog-scrollable">
          <div className="modal-content">
            <form onSubmit={handleSubmit} noValidate>
              <div className="modal-header">
                <h2 className="modal-title h5">
                  {isEditMode ? 'Modificar movimiento' : 'Registrar movimiento'}
                </h2>
                <button
                  type="button"
                  className="btn-close"
                  onClick={onClose}
                  aria-label="Cerrar"
                  disabled={saving}
                />
              </div>

              <div className="modal-body">
                {formError ? (
                  <div className="alert alert-danger py-2" role="alert">
                    {formError}
                  </div>
                ) : null}

                <div className="row g-3 mb-3">
                  <div className="col-sm-6 col-lg-4">
                    <label htmlFor="tipoMovimiento" className="form-label">
                      Tipo
                    </label>
                    <select
                      id="tipoMovimiento"
                      className="form-select"
                      value={tipo}
                      onChange={(e) =>
                        setTipo(e.target.value as TipoMovimientoStock)
                      }
                      disabled={saving}
                    >
                      {TIPO_MOVIMIENTO_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-sm-6 col-lg-4">
                    <label htmlFor="ubicacionMovimiento" className="form-label">
                      Ubicación
                    </label>
                    <select
                      id="ubicacionMovimiento"
                      className="form-select"
                      value={ubicacionId}
                      onChange={(e) => setUbicacionId(e.target.value)}
                      disabled={saving}
                    >
                      {ubicaciones.map((ubicacion) => (
                        <option key={ubicacion.id} value={ubicacion.id}>
                          {ubicacion.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                  <div>
                    <span className="fw-semibold">Productos</span>
                    <div className="form-text mt-0">{cantidadHelp(tipo)}</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary"
                    onClick={addLinea}
                    disabled={
                      saving || isEditMode || productosParaNuevaLinea.length === 0
                    }
                  >
                    <i className="bi bi-plus-lg me-1" />
                    Agregar línea
                  </button>
                </div>

                <div className="border rounded p-2 p-md-3 mb-3 vstack gap-3">
                  <div className="row g-2 d-none d-md-flex small text-muted fw-semibold mb-2 px-1">
                    <div className="col">Producto</div>
                    <div className="col-md-3 col-lg-2">{cantidadColumnLabel}</div>
                    <div className="col-auto" style={{ width: 44 }} aria-hidden />
                  </div>

                  {lineas.map((linea, index) => {
                    const opcionesProducto = getProductosParaLinea(linea.key);

                    return (
                      <div
                        key={linea.key}
                        className="row g-2 align-items-end"
                      >
                        <div className="col-12 col-md">
                          <label
                            htmlFor={`producto-mov-${linea.key}`}
                            className="form-label small mb-1 d-md-none"
                          >
                            Producto {index + 1}
                          </label>
                          <select
                            id={`producto-mov-${linea.key}`}
                            className="form-select form-select-sm"
                            value={linea.productoId}
                            onChange={(e) =>
                              updateLinea(linea.key, {
                                productoId: e.target.value,
                              })
                            }
                            disabled={saving}
                          >
                            <option value="">Seleccionar...</option>
                            {opcionesProducto.map((producto) => (
                              <option key={producto.id} value={producto.id}>
                                {formatProductoOption(producto.codigo, producto)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="col-8 col-md-3 col-lg-2">
                          <label
                            htmlFor={`cantidad-mov-${linea.key}`}
                            className="form-label small mb-1 d-md-none"
                          >
                            {cantidadColumnLabel}
                          </label>
                          <input
                            id={`cantidad-mov-${linea.key}`}
                            type="number"
                            step="1"
                            min={cantidadSigned || esInventario ? undefined : '1'}
                            className="form-control form-control-sm"
                            value={linea.cantidad}
                            onChange={(e) =>
                              updateLinea(linea.key, {
                                cantidad: cantidadSigned
                                  ? sanitizeCantidadEnteraSigned(e.target.value)
                                  : sanitizeCantidadEntera(e.target.value),
                              })
                            }
                            disabled={saving}
                            placeholder="0"
                          />
                        </div>

                        <div className="col-4 col-md-auto">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger w-100"
                            onClick={() => removeLinea(linea.key)}
                            disabled={saving || lineas.length <= 1 || isEditMode}
                            aria-label={`Quitar línea ${index + 1}`}
                          >
                            <i className="bi bi-trash" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mb-0">
                  <label htmlFor="motivoMovimiento" className="form-label">
                    Motivo{requiereMotivo ? ' *' : ''}
                  </label>
                  <textarea
                    id="motivoMovimiento"
                    className="form-control"
                    rows={2}
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    disabled={saving}
                    placeholder={
                      requiereMotivo
                        ? 'Describí el motivo del ajuste'
                        : 'Opcional para todos los productos de esta carga'
                    }
                  />
                </div>
              </div>

              <div className="modal-footer flex-wrap gap-2">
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
                  {saving
                    ? isEditMode
                      ? 'Guardando...'
                      : 'Registrando...'
                    : submitLabel}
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
