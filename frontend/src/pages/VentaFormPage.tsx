import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { useAuth } from '../context/AuthContext';
import { canWriteVentas } from '../lib/permissions';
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
import { calcularEnvasesVendidosDesdeMercaderia } from '../utils/envase-producto';
import { parseCantidadEntera, sanitizeCantidadEntera } from '../utils/cantidad';
import { calcularTotalesDocumento } from '../utils/documento-totales';
import { useImpuestosIva } from '../hooks/useImpuestosIva';
import { precioSinIva, subtotalLineaNeto } from '../utils/impuestos';
import { formatCantidad } from '../types/stock';
import { todayIsoDate } from '../utils/fecha';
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

interface CreditoExcedidoInfo {
  limite: number;
  saldoActual: number;
  nuevoSaldo: number;
  exceso: number;
}

function extractCreditoExcedido(err: unknown): CreditoExcedidoInfo | null {
  if (!(err instanceof ApiError) || err.status !== 409) {
    return null;
  }

  const body = err.body as { message?: Record<string, unknown> } | undefined;
  const payload = body?.message;

  if (
    payload &&
    typeof payload === 'object' &&
    payload.codigo === 'CREDITO_EXCEDIDO'
  ) {
    return {
      limite: Number(payload.limite),
      saldoActual: Number(payload.saldoActual),
      nuevoSaldo: Number(payload.nuevoSaldo),
      exceso: Number(payload.exceso),
    };
  }

  return null;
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
  const canEdit = canWriteVentas(user?.rol);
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
  const [fechaCobroCheque, setFechaCobroCheque] = useState(todayIsoDate());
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
  const [envasesVendidosGuardados, setEnvasesVendidosGuardados] = useState<
    Array<{ productoId: string; cantidad: number; precioUnitario: number }>
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [creditoExcedido, setCreditoExcedido] = useState<CreditoExcedidoInfo | null>(
    null,
  );

  const readonly = !canEdit || estado !== 'BORRADOR';
  const ivaPorcentaje = useImpuestosIva();
  const descuentoPorcentajeNumero = Number(descuentoPorcentaje) || 0;
  const descuentoMontoNumero = Number(descuento) || 0;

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
              .filter((d) => d.tipoLinea === 'MERCADERIA' || !d.tipoLinea)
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
          setEnvasesVendidosGuardados(
            venta.detalles
              .filter((d) => d.tipoLinea === 'ENVASE_VENDIDO')
              .map((detalle) => ({
                productoId: detalle.productoId,
                cantidad: detalle.cantidad,
                precioUnitario: detalle.precioUnitario,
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

  const productosIdsEnLineas = useMemo(
    () => new Set(lineas.map((linea) => linea.productoId).filter(Boolean)),
    [lineas],
  );

  const productosParaNuevaLinea = useMemo(
    () =>
      productosMercaderia.filter(
        (producto) =>
          !productosIdsEnLineas.has(producto.id) &&
          getStockProducto(producto.id) > 0,
      ),
    [productosMercaderia, productosIdsEnLineas, getStockProducto],
  );

  const getProductosParaLinea = useCallback(
    (lineaKey: string) => {
      const lineaActual = lineas.find((linea) => linea.key === lineaKey);
      const idsEnOtrasLineas = new Set(
        lineas
          .filter((linea) => linea.key !== lineaKey && linea.productoId)
          .map((linea) => linea.productoId),
      );

      return productosMercaderia.filter(
        (producto) =>
          (getStockProducto(producto.id) > 0 &&
            !idsEnOtrasLineas.has(producto.id)) ||
          producto.id === lineaActual?.productoId,
      );
    },
    [getStockProducto, lineas, productosMercaderia],
  );

  const getMaxCantidadProducto = useCallback(
    (productoId: string) => getStockProducto(productoId),
    [getStockProducto],
  );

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

          const idsAsignados = new Set<string>();

          return current.map((linea) => {
            const stockTotal = linea.productoId ? (map[linea.productoId] ?? 0) : 0;

            if (
              linea.productoId &&
              stockTotal > 0 &&
              !idsAsignados.has(linea.productoId)
            ) {
              idsAsignados.add(linea.productoId);
              const cantidadActual = Number(linea.cantidad) || 0;
              const cantidad = Math.min(
                cantidadActual > 0 ? cantidadActual : 1,
                stockTotal,
              );

              return { ...linea, cantidad: String(cantidad) };
            }

            const producto = conStock.find((p) => !idsAsignados.has(p.id));

            if (!producto) {
              return { ...linea, productoId: '', cantidad: '0' };
            }

            idsAsignados.add(producto.id);

            return {
              ...linea,
              productoId: producto.id,
              cantidad: '1',
              precioUnitario: String(producto.precioVenta),
            };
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

  const lineasEnvasesVendidos = useMemo(() => {
    if (readonly && envasesVendidosGuardados.length > 0) {
      return envasesVendidosGuardados
        .map((detalle) => {
          const producto = productosEnvases.find(
            (item) => item.id === detalle.productoId,
          );

          if (!producto) {
            return null;
          }

          return {
            productoId: detalle.productoId,
            producto,
            cantidad: detalle.cantidad,
            precioUnitario: detalle.precioUnitario,
          };
        })
        .filter((linea) => linea !== null);
    }

    return calcularEnvasesVendidosDesdeMercaderia(
      lineas,
      productosMercaderia,
      productosEnvases,
    );
  }, [
    lineas,
    productosMercaderia,
    productosEnvases,
    readonly,
    envasesVendidosGuardados,
  ]);

  function getPrecioMercaderia(linea: LineaForm): number {
    if (readonly) {
      return Number(linea.precioUnitario) || 0;
    }

    return (
      productosMercaderia.find((item) => item.id === linea.productoId)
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

  function getPrecioUnitarioMostrado(precioConIva: number): number {
    return precioSinIva(precioConIva, ivaPorcentaje);
  }

  const totales = useMemo(() => {
    const lineasMercaderia = lineas.map((linea) => ({
      cantidad: Number(linea.cantidad) || 0,
      precioUnitarioConIva: getPrecioMercaderia(linea),
      esProducto: true,
    }));

    const lineasEnvasesVendidosTotales = lineasEnvasesVendidos.map((linea) => ({
      cantidad: linea.cantidad,
      precioUnitarioConIva: linea.precioUnitario,
      esProducto: false,
    }));

    const lineasCredito = lineasEnvases.map((linea) => ({
      cantidad: Number(linea.cantidad) || 0,
      precioUnitarioConIva: getPrecioEnvase(linea),
    }));

    return calcularTotalesDocumento(
      [...lineasMercaderia, ...lineasEnvasesVendidosTotales],
      lineasCredito,
      descuentoMontoNumero,
      descuentoPorcentajeNumero,
      ivaPorcentaje,
    );
  }, [
    lineas,
    lineasEnvases,
    lineasEnvasesVendidos,
    productosMercaderia,
    productosEnvases,
    descuentoMontoNumero,
    descuentoPorcentajeNumero,
    ivaPorcentaje,
    readonly,
  ]);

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
        ...lineasEnvasesVendidos.map((linea) => ({
          productoId: linea.productoId,
          cantidad: linea.cantidad,
          precioUnitario: linea.precioUnitario,
          tipoLinea: 'ENVASE_VENDIDO' as const,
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

  function validarStockLineas(): string | null {
    const idsVistos = new Set<string>();

    for (const linea of lineas) {
      if (!linea.productoId) {
        return 'Seleccioná un producto en cada línea de mercadería';
      }

      if (idsVistos.has(linea.productoId)) {
        const producto = productosMercaderia.find((p) => p.id === linea.productoId);
        const nombre = producto
          ? formatProductoOption(producto.codigo, producto)
          : linea.productoId;
        return `El producto "${nombre}" está en más de una línea. Ajustá la cantidad en una sola línea.`;
      }

      idsVistos.add(linea.productoId);

      const cantidad = parseCantidadEntera(linea.cantidad);
      if (cantidad <= 0) {
        return 'Cada línea debe tener una cantidad mayor a cero';
      }

      const stock = getStockProducto(linea.productoId);
      if (cantidad > stock) {
        const producto = productosMercaderia.find((p) => p.id === linea.productoId);
        const nombre = producto
          ? formatProductoOption(producto.codigo, producto)
          : linea.productoId;
        return `Stock insuficiente para "${nombre}". Disponible: ${formatCantidad(stock)}, solicitado: ${formatCantidad(cantidad)}`;
      }
    }

    return null;
  }

  async function handleSave() {
    setSaving(true);
    setError(null);

    const errorStock = validarStockLineas();
    if (errorStock) {
      setError(errorStock);
      setSaving(false);
      return;
    }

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
        setEnvasesVendidosGuardados(
          venta.detalles
            .filter((d) => d.tipoLinea === 'ENVASE_VENDIDO')
            .map((detalle) => ({
              productoId: detalle.productoId,
              cantidad: detalle.cantidad,
              precioUnitario: detalle.precioUnitario,
            })),
        );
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

  async function ejecutarConfirmar(confirmarExcesoCredito = false) {
    if (!id) {
      return;
    }

    if (
      formaPago === 'CONTADO' &&
      medioPago === 'CHEQUE' &&
      !fechaCobroCheque
    ) {
      setError('Indicá la fecha de cobro del cheque');
      return;
    }

    await ventasService.update(id, buildPayload());
    await ventasService.confirmar(id, {
      formaPago,
      medioPago: formaPago === 'CONTADO' ? medioPago : undefined,
      fechaCobroCheque:
        formaPago === 'CONTADO' && medioPago === 'CHEQUE'
          ? fechaCobroCheque
          : undefined,
      confirmarExcesoCredito,
    });
    navigate('/ventas');
  }

  async function handleConfirmar() {
    if (!id) {
      return;
    }

    setConfirming(true);
    setError(null);
    setCreditoExcedido(null);

    const errorStock = validarStockLineas();
    if (errorStock) {
      setError(errorStock);
      setConfirming(false);
      return;
    }

    try {
      await ejecutarConfirmar(false);
    } catch (err) {
      const credito = extractCreditoExcedido(err);
      if (credito) {
        setCreditoExcedido(credito);
      } else {
        setError(
          err instanceof ApiError ? err.message : 'No se pudo confirmar la venta',
        );
      }
    } finally {
      setConfirming(false);
    }
  }

  async function handleConfirmarConExcesoCredito() {
    setConfirming(true);
    setError(null);

    try {
      await ejecutarConfirmar(true);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo confirmar la venta',
      );
    } finally {
      setConfirming(false);
      setCreditoExcedido(null);
    }
  }

  function addLinea() {
    const producto = productosParaNuevaLinea[0];

    if (!producto) {
      return;
    }

    const stock = getStockProducto(producto.id);

    setLineas((current) => [
      ...current,
      {
        key: crypto.randomUUID(),
        productoId: producto.id,
        cantidad: String(Math.min(1, stock)),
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
    const producto = productosMercaderia.find((p) => p.id === productoId);
    const max = getMaxCantidadProducto(productoId);
    updateLinea(key, {
      productoId,
      cantidad: max > 0 ? '1' : '0',
      precioUnitario: String(producto?.precioVenta ?? 0),
    });
  }

  function onCantidadChange(key: string, productoId: string, value: string) {
    const max = getMaxCantidadProducto(productoId);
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

            {formaPago === 'CONTADO' && medioPago === 'CHEQUE' ? (
              <div className="col-md-4">
                <label htmlFor="fechaCobroCheque" className="form-label">
                  Fecha cobro cheque
                </label>
                <input
                  id="fechaCobroCheque"
                  type="date"
                  className="form-control"
                  value={fechaCobroCheque}
                  onChange={(e) => setFechaCobroCheque(e.target.value)}
                  disabled={readonly}
                  required
                />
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
              disabled={productosParaNuevaLinea.length === 0}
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
                <th style={{ width: 140 }}>Precio unit. s/IVA</th>
                <th className="text-end" style={{ width: 120 }}>Subtotal</th>
                {!readonly ? <th style={{ width: 60 }} /> : null}
              </tr>
            </thead>
            <tbody>
              {lineas.map((linea) => {
                const precioConIva = getPrecioMercaderia(linea);
                const precioUnitario = getPrecioUnitarioMostrado(precioConIva);
                const subtotalLinea = subtotalLineaNeto(
                  Number(linea.cantidad) || 0,
                  precioConIva,
                  ivaPorcentaje,
                );
                const stockTotal = getStockProducto(linea.productoId);
                const maxCantidad = getMaxCantidadProducto(linea.productoId);
                const opcionesProducto = getProductosParaLinea(linea.key);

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
                        max={maxCantidad > 0 ? maxCantidad : undefined}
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
                        disabled={readonly || maxCantidad <= 0}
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

      {lineasEnvasesVendidos.length > 0 ? (
        <div className="card border-0 shadow-sm mb-4 app-data-table-card">
          <div className="card-header">
            <span className="fw-semibold">Envases vendidos</span>
          </div>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Envase</th>
                  <th style={{ width: 120 }}>Cantidad</th>
                  <th style={{ width: 140 }}>Precio venta s/IVA</th>
                  <th className="text-end" style={{ width: 120 }}>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {lineasEnvasesVendidos.map((linea) => {
                  const precioUnitario = getPrecioUnitarioMostrado(linea.precioUnitario);
                  const subtotalLinea = subtotalLineaNeto(
                    linea.cantidad,
                    linea.precioUnitario,
                    ivaPorcentaje,
                  );

                  return (
                    <tr key={linea.productoId}>
                      <td>
                        {formatProductoOption(linea.producto.codigo, linea.producto)}
                      </td>
                      <td>{linea.cantidad}</td>
                      <td className="text-end">
                        {formatMoneda(precioUnitario)}
                      </td>
                      <td className="text-end">{formatMoneda(subtotalLinea)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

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
                  <th style={{ width: 140 }}>Precio depósito s/IVA</th>
                  <th className="text-end" style={{ width: 120 }}>Crédito</th>
                  {!readonly ? <th style={{ width: 60 }} /> : null}
                </tr>
              </thead>
              <tbody>
                {lineasEnvases.map((linea) => {
                  const precioConIva = getPrecioEnvase(linea);
                  const precioUnitario = getPrecioUnitarioMostrado(precioConIva);
                  const credito = subtotalLineaNeto(
                    Number(linea.cantidad) || 0,
                    precioConIva,
                    ivaPorcentaje,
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
            <div>
              Subtotal productos (s/IVA):{' '}
              {formatMoneda(totales.subtotalProductos)}
            </div>
            {totales.subtotalEnvasesComprados > 0 ? (
              <div>
                Envases vendidos (s/IVA):{' '}
                {formatMoneda(totales.subtotalEnvasesComprados)}
              </div>
            ) : null}
            {totales.creditoEnvases > 0 ? (
              <div className="text-success">
                Crédito por envases (s/IVA): −{formatMoneda(totales.creditoEnvases)}
              </div>
            ) : null}
            <div>Subtotal (s/IVA): {formatMoneda(totales.subtotal)}</div>
            {totales.descuentoPorcentajeMonto > 0 ? (
              <div>
                Descuento ({descuentoPorcentaje}%):{' '}
                {formatMoneda(totales.descuentoPorcentajeMonto)}
              </div>
            ) : null}
            {totales.descuentoMonto > 0 ? (
              <div>Descuento ($): {formatMoneda(totales.descuentoMonto)}</div>
            ) : null}
            <div>
              Subtotal neto (s/IVA):{' '}
              {formatMoneda(totales.subtotalNetoConDescuentoMonto)}
            </div>
            <div>
              IVA ({ivaPorcentaje}%): {formatMoneda(totales.montoIva)}
            </div>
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

      {creditoExcedido ? (
        <>
          <div className="modal-backdrop fade show" />
          <div className="modal fade show d-block" tabIndex={-1} role="dialog">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">Límite de crédito excedido</h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setCreditoExcedido(null)}
                    disabled={confirming}
                    aria-label="Cerrar"
                  />
                </div>
                <div className="modal-body">
                  <p>
                    El cliente supera su límite de crédito. ¿Deseás confirmar la
                    venta de todas formas?
                  </p>
                  <ul className="mb-0">
                    <li>
                      Límite: <strong>{formatMoneda(creditoExcedido.limite)}</strong>
                    </li>
                    <li>
                      Saldo actual:{' '}
                      <strong>{formatMoneda(creditoExcedido.saldoActual)}</strong>
                    </li>
                    <li>
                      Saldo tras venta:{' '}
                      <strong>{formatMoneda(creditoExcedido.nuevoSaldo)}</strong>
                    </li>
                    <li className="text-danger">
                      Exceso: <strong>{formatMoneda(creditoExcedido.exceso)}</strong>
                    </li>
                  </ul>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setCreditoExcedido(null)}
                    disabled={confirming}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn btn-warning"
                    onClick={() => void handleConfirmarConExcesoCredito()}
                    disabled={confirming}
                  >
                    {confirming ? 'Confirmando...' : 'Confirmar igualmente'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}
