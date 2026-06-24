import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import { comprasService } from '../services/compras.service';
import type { Producto } from '../services/productos.service';
import { productosService } from '../services/productos.service';
import { stockService } from '../services/stock.service';
import type { CompraPayload, ProveedorOption, UbicacionOption } from '../types/compra';
import {
  ESTADO_COMPRA_BADGE,
  ESTADO_COMPRA_LABELS,
  formatMoneda,
} from '../types/compra';
import { isCategoriaBotellas } from '../types/detalle-linea';
import { formatProductoOption } from '../types/producto';
import { formatCantidad } from '../types/stock';
import { parseCantidadEntera, sanitizeCantidadEntera } from '../utils/cantidad';
import { calcularTotalesDocumento } from '../utils/documento-totales';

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

export function CompraFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canEdit = user?.rol === 'ADMIN' || user?.rol === 'DEPOSITO';
  const isNew = !id;

  const [proveedores, setProveedores] = useState<ProveedorOption[]>([]);
  const [ubicaciones, setUbicaciones] = useState<UbicacionOption[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [proveedorId, setProveedorId] = useState('');
  const [ubicacionDestinoId, setUbicacionDestinoId] = useState('');
  const [fecha, setFecha] = useState(todayIsoDate());
  const [descuento, setDescuento] = useState('0');
  const [descuentoPorcentaje, setDescuentoPorcentaje] = useState('0');
  const [observaciones, setObservaciones] = useState('');
  const [lineas, setLineas] = useState<LineaForm[]>([emptyLinea()]);
  const [lineasEnvases, setLineasEnvases] = useState<LineaForm[]>([]);
  const [stockPorProducto, setStockPorProducto] = useState<Record<string, number>>(
    {},
  );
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

  useEffect(() => {
    async function loadCatalogos() {
      setLoading(true);
      setError(null);

      try {
        const [proveedoresData, ubicacionesData, productosData] =
          await Promise.all([
            comprasService.listProveedores(),
            comprasService.listUbicaciones(),
            productosService.list(),
          ]);

        setProveedores(proveedoresData);
        setUbicaciones(ubicacionesData);
        setProductos(productosData.filter((p) => p.activo));

        if (isNew) {
          const mercaderia = productosData.filter(
            (p) => p.activo && !isCategoriaBotellas(p.categoriaNombre),
          );
          setProveedorId(proveedoresData[0]?.id ?? '');
          setUbicacionDestinoId(ubicacionesData[0]?.id ?? '');
          if (mercaderia[0]) {
            setLineas([
              {
                key: crypto.randomUUID(),
                productoId: mercaderia[0].id,
                cantidad: '1',
                precioUnitario: String(mercaderia[0].precioCompra),
              },
            ]);
          }
          setLineasEnvases([]);
        } else if (id) {
          const compra = await comprasService.get(id);
          setNumero(compra.numero);
          setEstado(compra.estado);
          setProveedorId(compra.proveedorId);
          setUbicacionDestinoId(compra.ubicacionDestinoId);
          setFecha(compra.fecha.slice(0, 10));
          setDescuento(String(compra.descuento));
          setDescuentoPorcentaje(String(compra.descuentoPorcentaje ?? 0));
          setObservaciones(compra.observaciones ?? '');
          setLineas(
            compra.detalles
              .filter((d) => d.tipoLinea !== 'ENVASE_ENTREGADO')
              .map((detalle) => ({
                key: detalle.id ?? crypto.randomUUID(),
                productoId: detalle.productoId,
                cantidad: String(Math.trunc(detalle.cantidad)),
                precioUnitario: String(detalle.precioUnitario),
              })),
          );
          setLineasEnvases(
            compra.detalles
              .filter((d) => d.tipoLinea === 'ENVASE_ENTREGADO')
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
          err instanceof ApiError ? err.message : 'No se pudo cargar la compra',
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

  const getStockRestanteParaEnvase = useCallback(
    (lineaKey: string, productoId: string) => {
      if (!productoId) {
        return 0;
      }

      const total = getStockProducto(productoId);
      const usadoEnOtras = lineasEnvases
        .filter(
          (linea) => linea.key !== lineaKey && linea.productoId === productoId,
        )
        .reduce((acc, linea) => acc + (Number(linea.cantidad) || 0), 0);

      return Math.max(0, total - usadoEnOtras);
    },
    [getStockProducto, lineasEnvases],
  );

  useEffect(() => {
    if (!ubicacionDestinoId) {
      return;
    }

    let cancelled = false;

    async function loadStock() {
      try {
        const items = await stockService.getStockActual({
          ubicacionId: ubicacionDestinoId,
        });

        if (cancelled) {
          return;
        }

        const map: Record<string, number> = {};
        for (const item of items) {
          map[item.productoId] = item.cantidad;
        }

        setStockPorProducto(map);

        if (!readonly) {
          setLineasEnvases((current) =>
            current.map((linea) => {
              if (!linea.productoId) {
                return linea;
              }

              const usadoEnOtras = current
                .filter(
                  (otra) =>
                    otra.key !== linea.key && otra.productoId === linea.productoId,
                )
                .reduce((acc, otra) => acc + (Number(otra.cantidad) || 0), 0);
              const max = Math.max(0, (map[linea.productoId] ?? 0) - usadoEnOtras);
              const cantidad = Math.min(
                Math.max(1, Number(linea.cantidad) || 1),
                max || 1,
              );

              return {
                ...linea,
                cantidad: max > 0 ? String(cantidad) : '0',
              };
            }),
          );
        }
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
  }, [ubicacionDestinoId, readonly]);

  function getPrecioMercaderia(linea: LineaForm): number {
    if (readonly) {
      return Number(linea.precioUnitario) || 0;
    }

    return (
      productosMercaderia.find((producto) => producto.id === linea.productoId)
        ?.precioCompra ?? 0
    );
  }

  function getPrecioEnvase(linea: LineaForm): number {
    if (readonly) {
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

  function buildPayload(): CompraPayload {
    return {
      proveedorId,
      ubicacionDestinoId,
      fecha,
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
          tipoLinea: 'ENVASE_ENTREGADO' as const,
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
        const compra = await comprasService.create(payload);
        navigate(`/compras/${compra.id}`, { replace: true });
      } else if (id) {
        await comprasService.update(id, payload);
        const compra = await comprasService.get(id);
        setEstado(compra.estado);
        setNumero(compra.numero);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo guardar la compra',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleEliminar() {
    const mensaje = isNew
      ? '¿Descartar esta compra sin guardar?'
      : '¿Eliminar este borrador de compra? Esta acción no se puede deshacer.';

    if (!window.confirm(mensaje)) {
      return;
    }

    if (isNew) {
      navigate('/compras');
      return;
    }

    if (!id) {
      return;
    }

    setDeleting(true);
    setError(null);

    try {
      await comprasService.remove(id);
      navigate('/compras');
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
      await comprasService.update(id, buildPayload());
      await comprasService.confirmar(id);
      navigate('/compras');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo confirmar la compra',
      );
    } finally {
      setConfirming(false);
    }
  }

  function addLinea() {
    const producto = productosMercaderia[0];
    setLineas((current) => [
      ...current,
      {
        key: crypto.randomUUID(),
        productoId: producto?.id ?? '',
        cantidad: '1',
        precioUnitario: producto ? String(producto.precioCompra) : '0',
      },
    ]);
  }

  function addLineaEnvase() {
    const producto = productosEnvases[0];
    if (!producto) {
      return;
    }

    const key = crypto.randomUUID();
    const max = getStockRestanteParaEnvase(key, producto.id);

    setLineasEnvases((current) => [
      ...current,
      {
        key,
        productoId: producto.id,
        cantidad: max > 0 ? '1' : '0',
        precioUnitario: '0',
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
    const max = getStockRestanteParaEnvase(key, productoId);

    updateLineaEnvase(key, {
      productoId,
      cantidad: max > 0 ? '1' : '0',
    });
  }

  function onCantidadEnvaseChange(
    key: string,
    productoId: string,
    value: string,
  ) {
    const max = getStockRestanteParaEnvase(key, productoId);
    updateLineaEnvase(key, {
      cantidad: max > 0 ? clampCantidadEntera(value, max) : '0',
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
    updateLinea(key, { productoId });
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
        title={isNew ? 'Nueva compra' : `Compra ${numero ?? ''}`}
        description="Registrá la compra al proveedor y confirmá para impactar stock"
      >
        <Link to="/compras" className="btn btn-outline-secondary">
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
          <span className={`badge ${ESTADO_COMPRA_BADGE[estado as keyof typeof ESTADO_COMPRA_BADGE] ?? 'text-bg-secondary'}`}>
            {ESTADO_COMPRA_LABELS[estado as keyof typeof ESTADO_COMPRA_LABELS] ?? estado}
          </span>
        </div>
      ) : null}

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-4">
              <label htmlFor="proveedor" className="form-label">
                Proveedor
              </label>
              <select
                id="proveedor"
                className="form-select"
                value={proveedorId}
                onChange={(e) => setProveedorId(e.target.value)}
                disabled={readonly}
                required
              >
                {proveedores.length === 0 ? (
                  <option value="">Sin proveedores</option>
                ) : (
                  proveedores.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.codigo} — {p.razonSocial}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="col-md-4">
              <label htmlFor="ubicacion" className="form-label">
                Ubicación destino
              </label>
              <select
                id="ubicacion"
                className="form-select"
                value={ubicacionDestinoId}
                onChange={(e) => setUbicacionDestinoId(e.target.value)}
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
            <button type="button" className="btn btn-sm btn-outline-primary" onClick={addLinea}>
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
                        step="1"
                        className="form-control form-control-sm"
                        value={linea.cantidad}
                        onChange={(e) =>
                          updateLinea(linea.key, {
                            cantidad: sanitizeCantidadEntera(e.target.value),
                          })
                        }
                        disabled={readonly}
                        required
                      />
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
          <span className="fw-semibold">Envases entregados</span>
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
            Opcional: registrá los envases vacíos que entregás a la bodega para
            descontar del total de la compra.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Envase</th>
                  <th style={{ width: 120 }}>Cantidad</th>
                  <th className="text-end" style={{ width: 90 }}>Stock</th>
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
                  const stockTotal = getStockProducto(linea.productoId);
                  const stockRestante = getStockRestanteParaEnvase(
                    linea.key,
                    linea.productoId,
                  );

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
                          max={stockRestante > 0 ? stockRestante : undefined}
                          step="1"
                          className="form-control form-control-sm"
                          value={linea.cantidad}
                          onChange={(e) =>
                            onCantidadEnvaseChange(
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
                          title={
                            stockRestante !== stockTotal
                              ? `Disponible para esta línea: ${formatCantidad(stockRestante)}`
                              : undefined
                          }
                        >
                          {formatCantidad(stockTotal)}
                        </span>
                      </td>
                      <td className="text-end">{formatMoneda(precioUnitario)}</td>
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
              Total a pagar: {formatMoneda(totales.total)}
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
                {confirming ? 'Confirmando...' : 'Confirmar compra'}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
