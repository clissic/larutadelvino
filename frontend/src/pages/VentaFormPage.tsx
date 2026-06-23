import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import type { Producto } from '../services/productos.service';
import { productosService } from '../services/productos.service';
import { ventasService } from '../services/ventas.service';
import type {
  ClienteOption,
  FormaPagoVenta,
  MedioPago,
  UbicacionOption,
  VentaPayload,
} from '../types/venta';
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

export function VentaFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canEdit = user?.rol === 'ADMIN' || user?.rol === 'VENDEDOR';
  const isNew = !id;

  const [clientes, setClientes] = useState<ClienteOption[]>([]);
  const [ubicaciones, setUbicaciones] = useState<UbicacionOption[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [clienteId, setClienteId] = useState('');
  const [ubicacionOrigenId, setUbicacionOrigenId] = useState('');
  const [fecha, setFecha] = useState(todayIsoDate());
  const [fechaEntrega, setFechaEntrega] = useState('');
  const [formaPago, setFormaPago] = useState<FormaPagoVenta>('CONTADO');
  const [medioPago, setMedioPago] = useState<MedioPago>('EFECTIVO');
  const [descuento, setDescuento] = useState('0');
  const [observaciones, setObservaciones] = useState('');
  const [lineas, setLineas] = useState<LineaForm[]>([emptyLinea()]);
  const [estado, setEstado] = useState<string>('BORRADOR');
  const [numero, setNumero] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const readonly = !canEdit || estado !== 'BORRADOR';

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
          if (productosData[0]) {
            setLineas([
              {
                key: crypto.randomUUID(),
                productoId: productosData[0].id,
                cantidad: '1',
                precioUnitario: String(productosData[0].precioVenta),
              },
            ]);
          }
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
          setObservaciones(venta.observaciones ?? '');
          setLineas(
            venta.detalles.map((detalle) => ({
              key: detalle.id ?? crypto.randomUUID(),
              productoId: detalle.productoId,
              cantidad: String(detalle.cantidad),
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

  const totales = useMemo(() => {
    const subtotal = lineas.reduce((acc, linea) => {
      const cantidad = Number(linea.cantidad) || 0;
      const precio = Number(linea.precioUnitario) || 0;
      return acc + cantidad * precio;
    }, 0);

    const desc = Math.min(Number(descuento) || 0, subtotal);

    return {
      subtotal,
      descuento: desc,
      total: subtotal - desc,
    };
  }, [lineas, descuento]);

  function buildPayload(): VentaPayload {
    return {
      clienteId,
      ubicacionOrigenId,
      fecha,
      fechaEntrega: fechaEntrega || undefined,
      formaPago,
      medioPago: formaPago === 'CONTADO' ? medioPago : undefined,
      descuento: Number(descuento) || 0,
      observaciones: observaciones.trim() || undefined,
      detalles: lineas.map((linea) => ({
        productoId: linea.productoId,
        cantidad: Number(linea.cantidad),
        precioUnitario: Number(linea.precioUnitario),
      })),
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
    const producto = productos[0];
    setLineas((current) => [
      ...current,
      {
        key: crypto.randomUUID(),
        productoId: producto?.id ?? '',
        cantidad: '1',
        precioUnitario: producto ? String(producto.precioVenta) : '0',
      },
    ]);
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
    const producto = productos.find((p) => p.id === productoId);
    updateLinea(key, {
      productoId,
      precioUnitario: producto ? String(producto.precioVenta) : '0',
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
              <label htmlFor="descuento" className="form-label">
                Descuento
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

            <div className="col-md-8">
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

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-header bg-white d-flex justify-content-between align-items-center">
          <span className="fw-semibold">Productos</span>
          {!readonly ? (
            <button type="button" className="btn btn-sm btn-outline-primary" onClick={addLinea}>
              <i className="bi bi-plus-lg me-1" />
              Agregar línea
            </button>
          ) : null}
        </div>
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Producto</th>
                <th style={{ width: 120 }}>Cantidad</th>
                <th style={{ width: 140 }}>Precio unit.</th>
                <th className="text-end" style={{ width: 120 }}>Subtotal</th>
                {!readonly ? <th style={{ width: 60 }} /> : null}
              </tr>
            </thead>
            <tbody>
              {lineas.map((linea) => {
                const subtotal =
                  (Number(linea.cantidad) || 0) *
                  (Number(linea.precioUnitario) || 0);

                return (
                  <tr key={linea.key}>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        value={linea.productoId}
                        onChange={(e) =>
                          onProductoChange(linea.key, e.target.value)
                        }
                        disabled={readonly}
                        required
                      >
                        {productos.map((producto) => (
                          <option key={producto.id} value={producto.id}>
                            {producto.codigo} — {producto.nombre}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0.0001"
                        step="0.0001"
                        className="form-control form-control-sm"
                        value={linea.cantidad}
                        onChange={(e) =>
                          updateLinea(linea.key, { cantidad: e.target.value })
                        }
                        disabled={readonly}
                        required
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="form-control form-control-sm"
                        value={linea.precioUnitario}
                        onChange={(e) =>
                          updateLinea(linea.key, {
                            precioUnitario: e.target.value,
                          })
                        }
                        disabled={readonly}
                        required
                      />
                    </td>
                    <td className="text-end">{formatMoneda(subtotal)}</td>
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
        <div className="card-footer bg-white">
          <div className="d-flex flex-column align-items-end gap-1">
            <div>Subtotal: {formatMoneda(totales.subtotal)}</div>
            <div>Descuento: {formatMoneda(totales.descuento)}</div>
            <div className="fw-semibold fs-5">Total: {formatMoneda(totales.total)}</div>
          </div>
        </div>
      </div>

      {!readonly ? (
        <div className="d-flex gap-2 justify-content-end">
          <button
            type="button"
            className="btn btn-outline-primary"
            onClick={() => void handleSave()}
            disabled={saving || confirming}
          >
            {saving ? 'Guardando...' : 'Guardar borrador'}
          </button>
          {!isNew ? (
            <button
              type="button"
              className="btn btn-success"
              onClick={() => void handleConfirmar()}
              disabled={saving || confirming}
            >
              {confirming ? 'Confirmando...' : 'Confirmar venta'}
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
