import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import type { Producto } from '../services/productos.service';
import { productosService } from '../services/productos.service';
import { stockService } from '../services/stock.service';
import { ventasService } from '../services/ventas.service';
import type {
  ClienteOption,
  FormaPagoVenta,
  MedioPago,
  UbicacionOption,
  VentaPayload,
} from '../types/venta';
import { formatProductoOption } from '../types/producto';
import { isCategoriaBotellas } from '../types/detalle-linea';
import { parseCantidadEntera, sanitizeCantidadEntera } from '../utils/cantidad';
import { calcularTotalesDocumento } from '../utils/documento-totales';
import { formatCantidad } from '../types/stock';
import {
  ESTADO_VENTA_BADGE,
  ESTADO_VENTA_LABELS,
  FORMA_PAGO_OPTIONS,
  MEDIO_PAGO_OPTIONS,
  formatMoneda,
} from '../types/venta';

interface LineaForm {
  key: string;
  productoId: string;
  cantidad: string;
  precioUnitario: string;
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyLinea(): LineaForm {
  return {
    key: crypto.randomUUID(),
    productoId: '',
    cantidad: '1',
    precioUnitario: '0',
  };
}

function clampCantidadEntera(value: string, max: number): string {
  const sanitized = sanitizeCantidadEntera(value);
  if (!sanitized) {
    return sanitized;
  }

  const cantidad = Number.parseInt(sanitized, 10);
  if (cantidad > max) {
    return String(max);
  }

  return sanitized;
}

export function VentaFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canEdit = user?.rol === 'ADMIN' || user?.rol === 'VENDEDOR';
  const isNew = !id;

  const [clientes, setClientes] = useState<ClienteOption[]>([]);
  const [ubicaciones, setUbicaciones] = useState<UbicacionOption[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [stockPorProducto, setStockPorProducto] = useState<Record<string, number>>(
    {},
  );
  const [clienteId, setClienteId] = useState('');
  const [ubicacionOrigenId, setUbicacionOrigenId] = useState('');
  const [fecha, setFecha] = useState(todayIsoDate());
  const [fechaEntrega, setFechaEntrega] = useState('');
  const [formaPago, setFormaPago] = useState<FormaPagoVenta>('CONTADO');
  const [medioPago, setMedioPago] = useState<MedioPago>('EFECTIVO');
  const [descuento, setDescuento] = useState('0');
  const [descuentoPorcentaje, setDescuentoPorcentaje] = useState('0');
  const [observaciones, setObservaciones] = useState('');
  const [lineas, setLineas] = useState<LineaForm[]>([emptyLinea()]);
  const [lineasEnvases, setLineasEnvases] = useState<LineaForm[]>([]);
  const [estado, setEstado] = useState<string>('BORRADOR');
  const [numero, setNumero] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const readonly = !canEdit || estado !== 'BORRADOR';

  const productosMercaderia = useMemo(
    () => productos.filter((p) => !isCategoriaBotellas(p.categoriaNombre)),
    [productos],
  );

  const productosEnvases = useMemo(
    () => productos.filter((p) => isCategoriaBotellas(p.categoriaNombre)),
    [productos],
  );

  const clienteSeleccionado = useMemo(
    () => clientes.find((c) => c.id === clienteId),
    [clientes, clienteId],
  );

  useEffect(() => {
    async function loadCatalogos() {
      setLoading(true);
      setError(null);

      try {
        const [clientesData, ubicacionesData, productosData] = await Promise.all([
          ventasService.listClientes(),
          ventasService.listUbicaciones(),
          productosService.list(),
        ]);

        setClientes(clientesData);
        setUbicaciones(ubicacionesData);
        setProductos(productosData.filter((p) => p.activo));

        if (isNew) {
          setClienteId(clientesData[0]?.id ?? '');
          setUbicacionOrigenId(ubicacionesData[0]?.id ?? '');
          setLineas([emptyLinea()]);
        } else if (id) {
          const venta = await ventasService.get(id);
          setNumero(venta.numero);
          setEstado(venta.estado);
          setClienteId(venta.clienteId);
          setUbicacionOrigenId(venta.ubicacionOrigenId);
          setFecha(venta.fecha.slice(0, 10));
          setFechaEntrega(venta.fechaEntrega?.slice(0, 10) ?? '');
          setFormaPago(venta.formaPago ?? 'CONTADO');
          setMedioPago(venta.medioPago ?? 'EFECTIVO');
          setDescuento(String(venta.descuento));
          setDescuentoPorcentaje(String(venta.descuentoPorcentaje ?? 0));
          setObservaciones(venta.observaciones ?? '');
          setLineas(
            venta.detalles
              .filter((d) => d.tipoLinea !== 'ENVASE_RECIBIDO')
              .map((detalle) => ({
                key: detalle.id ?? crypto.randomUUID(),
                productoId: detalle.productoId,
                cantidad: String(Math.trunc(detalle.cantidad)),
                precioUnitario: String(detalle.precioUnitario),
              })),
          );
          setLineasEnvases(
            venta.detalles
              .filter((d) => d.tipoLinea === 'ENVASE_RECIBIDO')
              .map((detalle) => ({
                key: detalle.id ?? crypto.randomUUID(),
                productoId: detalle.productoId,
                cantidad: String(Math.trunc(detalle.cantidad)),
                precioUnitario: String(detalle.precioUnitario),
              })),
          );
        }
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : 'No se pudo cargar la venta',
        );
      } finally {
        setLoading(false);
      }
    }

    void loadCatalogos();
  }, [id, isNew]);

  const getStockProducto = useCallback(
    (productoId: string) => stockPorProducto[productoId] ?? 0,
    [stockPorProducto],
  );

  const getStockRestanteParaLinea = useCallback(
    (lineaKey: string, productoId: string) => {
      if (!productoId) {
        return 0;
      }

      const total = getStockProducto(productoId);
      const usadoEnOtras = lineas
        .filter((linea) => linea.key !== lineaKey && linea.productoId === productoId)
        .reduce((acc, linea) => acc + (Number(linea.cantidad) || 0), 0);

      return Math.max(0, total - usadoEnOtras);
    },
    [getStockProducto, lineas],
  );

  const productosDisponibles = useMemo(() => {
    const idsEnLineas = new Set(
      lineas.map((linea) => linea.productoId).filter(Boolean),
    );

    return productosMercaderia.filter(
      (producto) =>
        getStockProducto(producto.id) > 0 || idsEnLineas.has(producto.id),
    );
  }, [productosMercaderia, getStockProducto, lineas]);

  useEffect(() => {
    if (!ubicacionOrigenId) {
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

        if (readonly) {
          return;
        }

        setLineas((current) => {
          const conStock = productosMercaderia.filter((p) => (map[p.id] ?? 0) > 0);

          if (conStock.length === 0) {
            return [{ ...emptyLinea(), productoId: '', cantidad: '0' }];
          }

          return current.map((linea) => {
            const stockTotal = map[linea.productoId] ?? 0;

            if (!linea.productoId || stockTotal <= 0) {
              const producto = conStock[0];
              return {
                ...linea,
                productoId: producto.id,
                cantidad: '1',
                precioUnitario: String(producto.precioVenta),
              };
            }

            const usadoEnOtras = current
              .filter(
                (otra) =>
                  otra.key !== linea.key && otra.productoId === linea.productoId,
              )
              .reduce((acc, otra) => acc + (Number(otra.cantidad) || 0), 0);
            const max = Math.max(0, stockTotal - usadoEnOtras);
            const cantidad = Math.min(
              Math.max(1, Number(linea.cantidad) || 1),
              max || 1,
            );

            return { ...linea, cantidad: String(cantidad) };
          });
        });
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
  }, [ubicacionOrigenId, readonly, productosMercaderia]);

  function getPrecioMercaderia(linea: LineaForm): number {
    if (readonly) {
      return Number(linea.precioUnitario) || 0;
    }

    return (
      productosMercaderia.find((producto) => producto.id === linea.productoId)
        ?.precioVenta ?? 0
    );
  }

  function getPrecioEnvase(linea: LineaForm): number {
    if (readonly) {
      return Number(linea.precioUnitario) || 0;
    }

    if (linea.precioUnitario && linea.precioUnitario !== '0') {
      return Number(linea.precioUnitario) || 0;
    }

    return (
      productosEnvases.find((producto) => producto.id === linea.productoId)
        ?.precioDeposito ?? 0
    );
  }

  const totales = useMemo(() => {
    const lineasMercaderia = lineas.map((linea) => ({
      cantidad: Number(linea.cantidad) || 0,
      precioUnitario: getPrecioMercaderia(linea),
    }));

    const lineasCredito = lineasEnvases.map((linea) => ({
      cantidad: Number(linea.cantidad) || 0,
      precioUnitario: getPrecioEnvase(linea),
    }));

    return calcularTotalesDocumento(
      lineasMercaderia,
      lineasCredito,
      Number(descuento) || 0,
      Number(descuentoPorcentaje) || 0,
    );
  }, [lineas, lineasEnvases, productosMercaderia, productosEnvases, descuento, descuentoPorcentaje, readonly]);

  function buildPayload(): VentaPayload {
    return {
      clienteId,
      ubicacionOrigenId,
      fecha,
      fechaEntrega: fechaEntrega || undefined,
      formaPago,
      medioPago: formaPago === 'CONTADO' ? medioPago : undefined,
      descuento: Number(descuento) || 0,
      descuentoPorcentaje: Number(descuentoPorcentaje) || 0,
      observaciones: observaciones.trim() || undefined,
      detalles: [
        ...lineas.map((linea) => ({
          productoId: linea.productoId,
          cantidad: parseCantidadEntera(linea.cantidad),
          precioUnitario: getPrecioMercaderia(linea),
          tipoLinea: 'MERCADERIA' as const,
        })),
        ...lineasEnvases.map((linea) => ({
          productoId: linea.productoId,
          cantidad: parseCantidadEntera(linea.cantidad),
          precioUnitario: getPrecioEnvase(linea),
          tipoLinea: 'ENVASE_RECIBIDO' as const,
        })),
      ],
    };
  }

  async function handleSave() {
    setSaving(true);
    setError(null);

    try {
      const payload = buildPayload();

      if (isNew) {
        const venta = await ventasService.create(payload);
        navigate(`/ventas/${venta.id}`, { replace: true });
      } else if (id) {
        await ventasService.update(id, payload);
        const venta = await ventasService.get(id);
        setEstado(venta.estado);
        setNumero(venta.numero);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo guardar la venta',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleEliminar() {
    const mensaje = isNew
      ? '¿Descartar esta venta sin guardar?'
      : '¿Eliminar este borrador de venta? Esta acción no se puede deshacer.';

    if (!window.confirm(mensaje)) {
      return;
    }

    if (isNew) {
      navigate('/ventas');
      return;
    }

    if (!id) {
      return;
    }

    setDeleting(true);
    setError(null);

    try {
      await ventasService.remove(id);
      navigate('/ventas');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo eliminar el borrador',
      );
    } finally {
      setDeleting(false);
    }
  }

  async function handleConfirmar() {
    if (!id) {
      return;
    }

    setConfirming(true);
    setError(null);

    try {
      await ventasService.update(id, buildPayload());
      await ventasService.confirmar(id);
      navigate('/ventas');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo confirmar la venta',
      );
    } finally {
      setConfirming(false);
    }
  }

  function addLinea() {
    const producto = productosDisponibles.find(
      (p) => getStockProducto(p.id) > 0,
    );

    if (!producto) {
      return;
    }

    setLineas((current) => [
      ...current,
      {
        key: crypto.randomUUID(),
        productoId: producto.id,
        cantidad: '1',
        precioUnitario: String(producto.precioVenta),
      },
    ]);
  }

  function addLineaEnvase() {
    const producto = productosEnvases[0];
    if (!producto) {
      return;
    }

    setLineasEnvases((current) => [
      ...current,
      {
        key: crypto.randomUUID(),
        productoId: producto.id,
        cantidad: '1',
        precioUnitario: String(producto.precioDeposito ?? 0),
      },
    ]);
  }

  function removeLineaEnvase(key: string) {
    setLineasEnvases((current) => current.filter((l) => l.key !== key));
  }

  function updateLineaEnvase(key: string, patch: Partial<LineaForm>) {
    setLineasEnvases((current) =>
      current.map((linea) => (linea.key === key ? { ...linea, ...patch } : linea)),
    );
  }

  function onEnvaseChange(key: string, productoId: string) {
    const producto = productosEnvases.find((p) => p.id === productoId);
    updateLineaEnvase(key, {
      productoId,
      precioUnitario: String(producto?.precioDeposito ?? 0),
    });
  }

  function removeLinea(key: string) {
    setLineas((current) =>
      current.length > 1 ? current.filter((l) => l.key !== key) : current,
    );
  }

  function updateLinea(key: string, patch: Partial<LineaForm>) {
    setLineas((current) =>
      current.map((linea) => (linea.key === key ? { ...linea, ...patch } : linea)),
    );
  }

  function onProductoChange(key: string, productoId: string) {
    const max = getStockRestanteParaLinea(key, productoId);
    updateLinea(key, {
      productoId,
      cantidad: max > 0 ? '1' : '0',
    });
  }

  function onCantidadChange(key: string, productoId: string, value: string) {
    const max = getStockRestanteParaLinea(key, productoId);
    updateLinea(key, {
      cantidad: max > 0 ? clampCantidadEntera(value, max) : '0',
    });
  }

  function onFormaPagoChange(value: FormaPagoVenta) {
    setFormaPago(value);
    if (value === 'CONTADO' && !medioPago) {
      setMedioPago('EFECTIVO');
    }
  }

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={isNew ? 'Nueva venta' : `Venta ${numero ?? ''}`}
        description="Seleccioná cliente, productos y forma de pago"
      >
        <Link to="/ventas" className="btn btn-outline-secondary">
          Volver al listado
        </Link>
      </PageHeader>

      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      {!isNew ? (
        <div className="mb-3">
          <span
            className={`badge ${ESTADO_VENTA_BADGE[estado as keyof typeof ESTADO_VENTA_BADGE] ?? 'text-bg-secondary'}`}
          >
            {ESTADO_VENTA_LABELS[estado as keyof typeof ESTADO_VENTA_LABELS] ?? estado}
          </span>
        </div>
      ) : null}

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-4">
              <label htmlFor="cliente" className="form-label">
                Cliente
              </label>
              <select
                id="cliente"
                className="form-select"
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value)}
                disabled={readonly}
                required
              >
                {clientes.length === 0 ? (
                  <option value="">Sin clientes</option>
                ) : (
                  clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.codigo} — {c.razonSocial}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="col-md-4">
              <label htmlFor="ubicacion" className="form-label">
                Ubicación origen
              </label>
              <select
                id="ubicacion"
                className="form-select"
                value={ubicacionOrigenId}
                onChange={(e) => setUbicacionOrigenId(e.target.value)}
                disabled={readonly}
                required
              >
                {ubicaciones.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-4">
              <label htmlFor="fecha" className="form-label">
                Fecha
              </label>
              <input
                id="fecha"
                type="date"
                className="form-control"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                disabled={readonly}
                required
              />
            </div>

            <div className="col-md-4">
              <label htmlFor="fechaEntrega" className="form-label">
                Fecha entrega
              </label>
              <input
                id="fechaEntrega"
                type="date"
                className="form-control"
                value={fechaEntrega}
                onChange={(e) => setFechaEntrega(e.target.value)}
                disabled={readonly}
              />
            </div>

            <div className="col-md-4">
              <label htmlFor="formaPago" className="form-label">
                Forma de pago
              </label>
              <select
                id="formaPago"
                className="form-select"
                value={formaPago}
                onChange={(e) =>
                  onFormaPagoChange(e.target.value as FormaPagoVenta)
                }
                disabled={readonly}
                required
              >
                {FORMA_PAGO_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {formaPago === 'CONTADO' ? (
              <div className="col-md-4">
                <label htmlFor="medioPago" className="form-label">
                  Medio de pago
                </label>
                <select
                  id="medioPago"
                  className="form-select"
                  value={medioPago}
                  onChange={(e) => setMedioPago(e.target.value as MedioPago)}
                  disabled={readonly}
                  required
                >
                  {MEDIO_PAGO_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {formaPago === 'CUENTA_CORRIENTE' && clienteSeleccionado ? (
              <div className="col-12">
                <div className="alert alert-info mb-0 py-2">
                  <i className="bi bi-info-circle me-2" />
                  Saldo actual:{' '}
                  <strong>
                    {formatMoneda(clienteSeleccionado.saldoCuentaCorriente)}
                  </strong>
                  {clienteSeleccionado.limiteCredito !== null ? (
                    <>
                      {' '}
                      — Límite de crédito:{' '}
                      <strong>
                        {formatMoneda(clienteSeleccionado.limiteCredito)}
                      </strong>
                    </>
                  ) : null}
                  {totales.total > 0 ? (
                    <>
                      {' '}
                      — Saldo tras venta:{' '}
                      <strong>
                        {formatMoneda(
                          clienteSeleccionado.saldoCuentaCorriente +
                            totales.total,
                        )}
                      </strong>
                    </>
                  ) : null}
                </div>
              </div>
            ) : null}

            <div className="col-md-4">
              <label htmlFor="descuentoPorcentaje" className="form-label">
                Descuento (%)
              </label>
              <div className="input-group">
                <input
                  id="descuentoPorcentaje"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  className="form-control"
                  value={descuentoPorcentaje}
                  onChange={(e) => setDescuentoPorcentaje(e.target.value)}
                  disabled={readonly}
                />
                <span className="input-group-text">%</span>
              </div>
            </div>

            <div className="col-md-4">
              <label htmlFor="descuento" className="form-label">
                Descuento ($)
              </label>
              <input
                id="descuento"
                type="number"
                min="0"
                step="0.01"
                className="form-control"
                value={descuento}
                onChange={(e) => setDescuento(e.target.value)}
                disabled={readonly}
              />
            </div>

            <div className="col-md-4">
              <label htmlFor="observaciones" className="form-label">
                Observaciones
              </label>
              <input
                id="observaciones"
                className="form-control"
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                disabled={readonly}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-4 app-data-table-card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <span className="fw-semibold">Productos</span>
          {!readonly ? (
            <button
              type="button"
              className="btn btn-sm btn-outline-primary"
              onClick={addLinea}
              disabled={productosDisponibles.every(
                (p) => getStockProducto(p.id) <= 0,
              )}
            >
              <i className="bi bi-plus-lg me-1" />
              Agregar línea
            </button>
          ) : null}
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Producto</th>
                <th style={{ width: 120 }}>Cantidad</th>
                <th className="text-end" style={{ width: 90 }}>Stock</th>
                <th style={{ width: 140 }}>Precio unit.</th>
                <th className="text-end" style={{ width: 120 }}>Subtotal</th>
                {!readonly ? <th style={{ width: 60 }} /> : null}
              </tr>
            </thead>
            <tbody>
              {lineas.map((linea) => {
                const precioUnitario = getPrecioMercaderia(linea);
                const subtotalLinea =
                  (Number(linea.cantidad) || 0) * precioUnitario;
                const stockTotal = getStockProducto(linea.productoId);
                const stockRestante = getStockRestanteParaLinea(
                  linea.key,
                  linea.productoId,
                );
                const opcionesProducto = productosDisponibles.some(
                  (p) => p.id === linea.productoId,
                )
                  ? productosDisponibles
                  : [
                      ...productosDisponibles,
                      ...productosMercaderia.filter((p) => p.id === linea.productoId),
                    ];

                return (
                  <tr key={linea.key}>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        value={linea.productoId}
                        onChange={(e) =>
                          onProductoChange(linea.key, e.target.value)
                        }
                        disabled={readonly || opcionesProducto.length === 0}
                        required
                      >
                        {opcionesProducto.length === 0 ? (
                          <option value="">Sin stock en esta ubicación</option>
                        ) : (
                          opcionesProducto.map((producto) => (
                            <option key={producto.id} value={producto.id}>
                              {formatProductoOption(producto.codigo, producto)}
                            </option>
                          ))
                        )}
                      </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        min="1"
                        max={stockRestante > 0 ? stockRestante : undefined}
                        step="1"
                        className="form-control form-control-sm"
                        value={linea.cantidad}
                        onChange={(e) =>
                          onCantidadChange(
                            linea.key,
                            linea.productoId,
                            e.target.value,
                          )
                        }
                        disabled={readonly || stockRestante <= 0}
                        required
                      />
                    </td>
                    <td className="text-end">
                      <span
                        className={
                          stockTotal <= 0 ? 'text-danger fw-semibold' : undefined
                        }
                      >
                        {formatCantidad(stockTotal)}
                      </span>
                    </td>
                    <td className="text-end">{formatMoneda(precioUnitario)}</td>
                    <td className="text-end">{formatMoneda(subtotalLinea)}</td>
                    {!readonly ? (
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => removeLinea(linea.key)}
                          title="Quitar línea"
                        >
                          <i className="bi bi-trash" />
                        </button>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-4 app-data-table-card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <span className="fw-semibold">Envases recibidos</span>
          {!readonly && productosEnvases.length > 0 ? (
            <button
              type="button"
              className="btn btn-sm btn-outline-primary"
              onClick={addLineaEnvase}
            >
              <i className="bi bi-plus-lg me-1" />
              Agregar envase
            </button>
          ) : null}
        </div>
        {lineasEnvases.length === 0 ? (
          <div className="card-body text-muted small">
            Opcional: registrá los envases vacíos que recibís del comercio para
            descontar del total de la venta.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Envase</th>
                  <th style={{ width: 120 }}>Cantidad</th>
                  <th style={{ width: 140 }}>Precio depósito</th>
                  <th className="text-end" style={{ width: 120 }}>Crédito</th>
                  {!readonly ? <th style={{ width: 60 }} /> : null}
                </tr>
              </thead>
              <tbody>
                {lineasEnvases.map((linea) => {
                  const precioUnitario = getPrecioEnvase(linea);
                  const credito =
                    (Number(linea.cantidad) || 0) * precioUnitario;

                  return (
                    <tr key={linea.key}>
                      <td>
                        <select
                          className="form-select form-select-sm"
                          value={linea.productoId}
                          onChange={(e) =>
                            onEnvaseChange(linea.key, e.target.value)
                          }
                          disabled={readonly}
                          required
                        >
                          {productosEnvases.map((producto) => (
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
                          step="1"
                          className="form-control form-control-sm"
                          value={linea.cantidad}
                          onChange={(e) =>
                            updateLineaEnvase(linea.key, {
                              cantidad: sanitizeCantidadEntera(e.target.value),
                            })
                          }
                          disabled={readonly}
                          required
                        />
                      </td>
                      <td>
                        {readonly ? (
                          <span className="text-end d-block">
                            {formatMoneda(precioUnitario)}
                          </span>
                        ) : (
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className="form-control form-control-sm"
                            value={linea.precioUnitario}
                            onChange={(e) =>
                              updateLineaEnvase(linea.key, {
                                precioUnitario: e.target.value,
                              })
                            }
                            required
                          />
                        )}
                      </td>
                      <td className="text-end text-success">
                        −{formatMoneda(credito)}
                      </td>
                      {!readonly ? (
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => removeLineaEnvase(linea.key)}
                            title="Quitar envase"
                          >
                            <i className="bi bi-trash" />
                          </button>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="card-footer">
          <div className="d-flex flex-column align-items-end gap-1">
            <div>Subtotal mercadería: {formatMoneda(totales.subtotalMercaderia)}</div>
            {totales.creditoEnvases > 0 ? (
              <div className="text-success">
                Crédito por envases: −{formatMoneda(totales.creditoEnvases)}
              </div>
            ) : null}
            <div>Subtotal: {formatMoneda(totales.subtotal)}</div>
            {totales.descuentoPorcentajeMonto > 0 ? (
              <div>
                Descuento ({descuentoPorcentaje}%):{' '}
                {formatMoneda(totales.descuentoPorcentajeMonto)}
              </div>
            ) : null}
            {totales.descuentoMonto > 0 ? (
              <div>Descuento ($): {formatMoneda(totales.descuentoMonto)}</div>
            ) : null}
            {totales.descuentoTotal > 0 ? (
              <div>Descuento total: {formatMoneda(totales.descuentoTotal)}</div>
            ) : null}
            <div className="fw-semibold fs-5">
              Total a cobrar: {formatMoneda(totales.total)}
            </div>
          </div>
        </div>
      </div>

      {!readonly ? (
        <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center">
          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={() => void handleEliminar()}
            disabled={saving || confirming || deleting}
          >
            {deleting ? 'Eliminando...' : 'Eliminar borrador'}
          </button>
          <div className="d-flex gap-2 ms-auto">
            <button
              type="button"
              className="btn btn-outline-primary"
              onClick={() => void handleSave()}
              disabled={saving || confirming || deleting}
            >
              {saving ? 'Guardando...' : 'Guardar borrador'}
            </button>
            {!isNew ? (
              <button
                type="button"
                className="btn btn-success"
                onClick={() => void handleConfirmar()}
                disabled={saving || confirming || deleting}
              >
                {confirming ? 'Confirmando...' : 'Confirmar venta'}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
