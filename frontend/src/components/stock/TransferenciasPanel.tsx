import { type FormEvent, useCallback, useEffect, useState } from 'react';
import type { Producto } from '../../services/productos.service';
import { stockService } from '../../services/stock.service';
import { transferenciasService } from '../../services/transferencias.service';
import { ApiError } from '../../services/api';
import type { UbicacionOption } from '../../types/stock';
import { formatCantidad } from '../../types/stock';
import type { Transferencia } from '../../types/transferencia';
import {
  ESTADO_TRANSFERENCIA_LABELS,
  formatFecha,
} from '../../types/transferencia';
import { formatProductoOption } from '../../types/producto';
import { isCategoriaBotellas } from '../../types/detalle-linea';
import { parseCantidadEntera, sanitizeCantidadEntera } from '../../utils/cantidad';
import { todayIsoDate } from '../../utils/fecha';

interface LineaTransferencia {
  key: string;
  productoId: string;
  cantidad: string;
}

function emptyLinea(): LineaTransferencia {
  return {
    key: crypto.randomUUID(),
    productoId: '',
    cantidad: '1',
  };
}

interface TransferenciasPanelProps {
  productos: Producto[];
  ubicaciones: UbicacionOption[];
  canEdit: boolean;
}

export function TransferenciasPanel({
  productos,
  ubicaciones,
  canEdit,
}: TransferenciasPanelProps) {
  const [transferencias, setTransferencias] = useState<Transferencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ubicacionOrigenId, setUbicacionOrigenId] = useState('');
  const [ubicacionDestinoId, setUbicacionDestinoId] = useState('');
  const [fecha, setFecha] = useState(todayIsoDate());
  const [observaciones, setObservaciones] = useState('');
  const [lineas, setLineas] = useState<LineaTransferencia[]>([emptyLinea()]);
  const [stockPorProducto, setStockPorProducto] = useState<Record<string, number>>(
    {},
  );

  const productosMercaderia = productos.filter(
    (p) => !isCategoriaBotellas(p.categoriaNombre),
  );

  const loadTransferencias = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await transferenciasService.list();
      setTransferencias(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudieron cargar las transferencias',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTransferencias();
  }, [loadTransferencias]);

  useEffect(() => {
    if (!ubicacionOrigenId) {
      setStockPorProducto({});
      return;
    }

    let cancelled = false;

    async function loadStock() {
      try {
        const items = await stockService.getStockActual({
          ubicacionId: ubicacionOrigenId,
        });

        if (cancelled) {
          return;
        }

        const map: Record<string, number> = {};
        for (const item of items) {
          if (item.cantidad > 0) {
            map[item.productoId] = item.cantidad;
          }
        }
        setStockPorProducto(map);
      } catch {
        if (!cancelled) {
          setStockPorProducto({});
        }
      }
    }

    void loadStock();

    return () => {
      cancelled = true;
    };
  }, [ubicacionOrigenId]);

  useEffect(() => {
    if (!ubicacionOrigenId && ubicaciones[0]) {
      setUbicacionOrigenId(ubicaciones[0].id);
    }
    if (!ubicacionDestinoId && ubicaciones[1]) {
      setUbicacionDestinoId(ubicaciones[1]?.id ?? ubicaciones[0]?.id ?? '');
    }
  }, [ubicaciones, ubicacionOrigenId, ubicacionDestinoId]);

  function getStock(productoId: string): number {
    return stockPorProducto[productoId] ?? 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!canEdit) {
      return;
    }

    if (ubicacionOrigenId === ubicacionDestinoId) {
      setError('La ubicación origen y destino deben ser distintas');
      return;
    }

    const detalles = lineas
      .filter((linea) => linea.productoId)
      .map((linea) => ({
        productoId: linea.productoId,
        cantidad: parseCantidadEntera(linea.cantidad),
      }));

    if (detalles.length === 0) {
      setError('Agregá al menos un producto');
      return;
    }

    for (const detalle of detalles) {
      const stock = getStock(detalle.productoId);
      if (detalle.cantidad <= 0) {
        setError('Cada línea debe tener cantidad mayor a cero');
        return;
      }
      if (detalle.cantidad > stock) {
        setError('Stock insuficiente en la ubicación origen');
        return;
      }
    }

    setSaving(true);
    setError(null);

    try {
      await transferenciasService.create({
        ubicacionOrigenId,
        ubicacionDestinoId,
        fecha,
        observaciones: observaciones.trim() || undefined,
        detalles,
      });
      setLineas([emptyLinea()]);
      setObservaciones('');
      await loadTransferencias();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo registrar la transferencia',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      {canEdit ? (
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-header fw-semibold">Nueva transferencia</div>
          <form onSubmit={handleSubmit}>
            <div className="card-body">
              <div className="row g-3 mb-3">
                <div className="col-md-4">
                  <label htmlFor="transferencia-origen" className="form-label">
                    Ubicación origen
                  </label>
                  <select
                    id="transferencia-origen"
                    className="form-select"
                    value={ubicacionOrigenId}
                    onChange={(e) => setUbicacionOrigenId(e.target.value)}
                    required
                    disabled={saving}
                  >
                    {ubicaciones.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-4">
                  <label htmlFor="transferencia-destino" className="form-label">
                    Ubicación destino
                  </label>
                  <select
                    id="transferencia-destino"
                    className="form-select"
                    value={ubicacionDestinoId}
                    onChange={(e) => setUbicacionDestinoId(e.target.value)}
                    required
                    disabled={saving}
                  >
                    {ubicaciones.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-4">
                  <label htmlFor="transferencia-fecha" className="form-label">
                    Fecha
                  </label>
                  <input
                    id="transferencia-fecha"
                    type="date"
                    className="form-control"
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    required
                    disabled={saving}
                  />
                </div>
                <div className="col-12">
                  <label htmlFor="transferencia-obs" className="form-label">
                    Observaciones
                  </label>
                  <input
                    id="transferencia-obs"
                    type="text"
                    className="form-control"
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    disabled={saving}
                  />
                </div>
              </div>

              <div className="table-responsive mb-3">
                <table className="table table-sm align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th style={{ width: 100 }}>Cantidad</th>
                      <th className="text-end" style={{ width: 90 }}>
                        Stock
                      </th>
                      <th style={{ width: 50 }} />
                    </tr>
                  </thead>
                  <tbody>
                    {lineas.map((linea) => {
                      const stock = getStock(linea.productoId);
                      return (
                        <tr key={linea.key}>
                          <td>
                            <select
                              className="form-select form-select-sm"
                              value={linea.productoId}
                              onChange={(e) =>
                                setLineas((current) =>
                                  current.map((item) =>
                                    item.key === linea.key
                                      ? { ...item, productoId: e.target.value }
                                      : item,
                                  ),
                                )
                              }
                              required
                              disabled={saving}
                            >
                              <option value="">Seleccionar...</option>
                              {productosMercaderia.map((producto) => (
                                <option key={producto.id} value={producto.id}>
                                  {formatProductoOption(producto.codigo, producto)}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <input
                              type="number"
                              min="1"
                              max={stock > 0 ? stock : undefined}
                              step="1"
                              className="form-control form-control-sm"
                              value={linea.cantidad}
                              onChange={(e) =>
                                setLineas((current) =>
                                  current.map((item) =>
                                    item.key === linea.key
                                      ? {
                                          ...item,
                                          cantidad: sanitizeCantidadEntera(
                                            e.target.value,
                                          ),
                                        }
                                      : item,
                                  ),
                                )
                              }
                              required
                              disabled={saving}
                            />
                          </td>
                          <td className="text-end">
                            {formatCantidad(stock)}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() =>
                                setLineas((current) =>
                                  current.length > 1
                                    ? current.filter((item) => item.key !== linea.key)
                                    : current,
                                )
                              }
                              disabled={saving || lineas.length <= 1}
                            >
                              <i className="bi bi-trash" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                className="btn btn-sm btn-outline-primary me-2"
                onClick={() =>
                  setLineas((current) => [...current, emptyLinea()])
                }
                disabled={saving}
              >
                <i className="bi bi-plus-lg me-1" />
                Agregar línea
              </button>
            </div>
            <div className="card-footer text-end">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving ? 'Registrando...' : 'Registrar transferencia'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <h5 className="mb-3">Historial</h5>

      {loading ? (
        <div className="text-center py-4">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      ) : transferencias.length === 0 ? (
        <p className="text-muted">No hay transferencias registradas.</p>
      ) : (
        <div className="card border-0 shadow-sm app-data-table-card">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Número</th>
                  <th>Fecha</th>
                  <th>Origen</th>
                  <th>Destino</th>
                  <th>Estado</th>
                  <th>Productos</th>
                </tr>
              </thead>
              <tbody>
                {transferencias.map((transferencia) => (
                  <tr key={transferencia.id}>
                    <td className="fw-medium">{transferencia.numero}</td>
                    <td>{formatFecha(transferencia.fecha)}</td>
                    <td>{transferencia.ubicacionOrigenNombre}</td>
                    <td>{transferencia.ubicacionDestinoNombre}</td>
                    <td>
                      {ESTADO_TRANSFERENCIA_LABELS[transferencia.estado]}
                    </td>
                    <td>
                      <small className="text-muted">
                        {transferencia.detalles
                          .map(
                            (d) =>
                              `${d.productoCodigo} × ${formatCantidad(d.cantidad)}`,
                          )
                          .join(', ')}
                      </small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
