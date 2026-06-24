import { type FormEvent, useEffect, useState } from 'react';
import type { Producto } from '../../services/productos.service';
import type { MovimientoPayload, TipoMovimientoStock, UbicacionOption } from '../../types/stock';
import { TIPO_MOVIMIENTO_OPTIONS } from '../../types/stock';
import { formatProductoOption } from '../../types/producto';
import {
  parseCantidadEntera,
  sanitizeCantidadEntera,
  sanitizeCantidadEnteraSigned,
} from '../../utils/cantidad';

interface MovimientoFormModalProps {
  show: boolean;
  productos: Producto[];
  ubicaciones: UbicacionOption[];
  saving?: boolean;
  onClose: () => void;
  onSubmit: (payload: MovimientoPayload) => Promise<void>;
}

export function MovimientoFormModal({
  show,
  productos,
  ubicaciones,
  saving = false,
  onClose,
  onSubmit,
}: MovimientoFormModalProps) {
  const [tipo, setTipo] = useState<TipoMovimientoStock>('COMPRA');
  const [productoId, setProductoId] = useState('');
  const [ubicacionId, setUbicacionId] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [cantidadContada, setCantidadContada] = useState('');
  const [motivo, setMotivo] = useState('');

  useEffect(() => {
    if (show) {
      setTipo('COMPRA');
      setProductoId(productos[0]?.id ?? '');
      setUbicacionId(ubicaciones[0]?.id ?? '');
      setCantidad('');
      setCantidadContada('');
      setMotivo('');
    }
  }, [show, productos, ubicaciones]);

  if (!show) {
    return null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload: MovimientoPayload = {
      productoId,
      ubicacionId,
      tipo,
      motivo: motivo.trim() || undefined,
    };

    if (tipo === 'INVENTARIO') {
      payload.cantidadContada = parseCantidadEntera(cantidadContada);
    } else {
      payload.cantidad = Number.parseInt(cantidad, 10);
    }

    await onSubmit(payload);
  }

  const esInventario = tipo === 'INVENTARIO';
  const requiereMotivo = tipo === 'AJUSTE';
  const cantidadSigned = tipo === 'AJUSTE';

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg">
          <div className="modal-content">
            <form onSubmit={handleSubmit}>
              <div className="modal-header">
                <h2 className="modal-title h5">Registrar movimiento</h2>
                <button
                  type="button"
                  className="btn-close"
                  onClick={onClose}
                  aria-label="Cerrar"
                />
              </div>

              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-md-6">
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
                      required
                    >
                      {TIPO_MOVIMIENTO_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-6">
                    <label htmlFor="ubicacionMovimiento" className="form-label">
                      Ubicación
                    </label>
                    <select
                      id="ubicacionMovimiento"
                      className="form-select"
                      value={ubicacionId}
                      onChange={(e) => setUbicacionId(e.target.value)}
                      required
                    >
                      {ubicaciones.map((ubicacion) => (
                        <option key={ubicacion.id} value={ubicacion.id}>
                          {ubicacion.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-12">
                    <label htmlFor="productoMovimiento" className="form-label">
                      Producto
                    </label>
                    <select
                      id="productoMovimiento"
                      className="form-select"
                      value={productoId}
                      onChange={(e) => setProductoId(e.target.value)}
                      required
                    >
                      {productos.map((producto) => (
                        <option key={producto.id} value={producto.id}>
                          {formatProductoOption(producto.codigo, producto)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {esInventario ? (
                    <div className="col-md-6">
                      <label htmlFor="cantidadContada" className="form-label">
                        Cantidad contada (inventario físico)
                      </label>
                      <input
                        id="cantidadContada"
                        type="number"
                        min="0"
                        step="1"
                        className="form-control"
                        value={cantidadContada}
                        onChange={(e) =>
                          setCantidadContada(
                            sanitizeCantidadEntera(e.target.value),
                          )
                        }
                        required
                      />
                      <div className="form-text">
                        Se registrará la diferencia respecto al stock actual.
                      </div>
                    </div>
                  ) : (
                    <div className="col-md-6">
                      <label htmlFor="cantidadMovimiento" className="form-label">
                        Cantidad
                      </label>
                      <input
                        id="cantidadMovimiento"
                        type="number"
                        step="1"
                        min={cantidadSigned ? undefined : '1'}
                        className="form-control"
                        value={cantidad}
                        onChange={(e) =>
                          setCantidad(
                            cantidadSigned
                              ? sanitizeCantidadEnteraSigned(e.target.value)
                              : sanitizeCantidadEntera(e.target.value),
                          )
                        }
                        required
                      />
                      <div className="form-text">
                        {tipo === 'COMPRA' && 'Ingreso: valor positivo.'}
                        {tipo === 'VENTA' && 'Egreso: ingresá la cantidad a descontar.'}
                        {tipo === 'AJUSTE' &&
                          'Positivo suma stock, negativo resta stock.'}
                      </div>
                    </div>
                  )}

                  <div className="col-12">
                    <label htmlFor="motivoMovimiento" className="form-label">
                      Motivo{requiereMotivo ? ' *' : ''}
                    </label>
                    <textarea
                      id="motivoMovimiento"
                      className="form-control"
                      rows={2}
                      value={motivo}
                      onChange={(e) => setMotivo(e.target.value)}
                      required={requiereMotivo}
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
                  {saving ? 'Registrando...' : 'Registrar movimiento'}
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
