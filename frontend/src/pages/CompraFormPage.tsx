import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { ProductoSearchSelect } from '../components/ui/ProductoSearchSelect';
import { RecibirCompraModal } from '../components/compras/RecibirCompraModal';
import { useAuth } from '../context/AuthContext';
import { canWriteCatalogo } from '../lib/permissions';
import { ApiError } from '../services/api';
import { comprasService } from '../services/compras.service';
import type { Producto } from '../services/productos.service';
import { productosService } from '../services/productos.service';
import type {
  Compra,
  CompraPayload,
  ProveedorOption,
  RecibirCompraPayload,
  UbicacionOption,
} from '../types/compra';
import {
  ESTADO_COMPRA_BADGE,
  ESTADO_COMPRA_LABELS,
  formatFecha,
  formatMoneda,
  MOTIVO_DIFERENCIA_LABELS,
} from '../types/compra';
import { isCategoriaBotellas } from '../types/detalle-linea';
import { formatProductoOption } from '../types/producto';
import { calcularEnvasesCompradosDesdeMercaderia } from '../utils/envase-producto';
import { parseCantidadEntera, sanitizeCantidadEntera } from '../utils/cantidad';
import { calcularCreditoNotasAplicable, calcularTotalesDocumento } from '../utils/documento-totales';
import { useImpuestosIva } from '../hooks/useImpuestosIva';
import { precioSinIva, subtotalLineaNeto } from '../utils/impuestos';
import { todayIsoDate } from '../utils/fecha';

interface LineaForm {
  key: string;
  productoId: string;
  cantidad: string;
  precioUnitario: string;
}

function emptyLinea(): LineaForm {
  return {
    key: crypto.randomUUID(),
    productoId: '',
    cantidad: '1',
    precioUnitario: '0',
  };
}

export function CompraFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canEdit = canWriteCatalogo(user?.rol);
  const isAdmin = user?.rol === 'ADMIN' || user?.rol === 'DEV';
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
  const [compraHistorica, setCompraHistorica] = useState(false);
  const [editUnlocked, setEditUnlocked] = useState(false);
  const [lineas, setLineas] = useState<LineaForm[]>([emptyLinea()]);
  const [creditoNotasGuardado, setCreditoNotasGuardado] = useState(0);
  const [usarCredito, setUsarCredito] = useState(true);
  const [estado, setEstado] = useState<string>('BORRADOR');
  const [compraActual, setCompraActual] = useState<Compra | null>(null);
  const [diferencias, setDiferencias] = useState<Compra['diferencias']>([]);
  const [numero, setNumero] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [solicitando, setSolicitando] = useState(false);
  const [recibiendo, setRecibiendo] = useState(false);
  const [restaurando, setRestaurando] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [recibirModalOpen, setRecibirModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [envasesCompradosGuardados, setEnvasesCompradosGuardados] = useState<
    Array<{ productoId: string; cantidad: number; precioUnitario: number }>
  >([]);
  const [error, setError] = useState<string | null>(null);

  const readonly = !canEdit || (estado !== 'BORRADOR' && !editUnlocked);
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

  const productosIdsEnLineas = useMemo(
    () => new Set(lineas.map((linea) => linea.productoId).filter(Boolean)),
    [lineas],
  );

  const productosParaNuevaLinea = useMemo(
    () =>
      productosMercaderia.filter(
        (producto) => !productosIdsEnLineas.has(producto.id),
      ),
    [productosMercaderia, productosIdsEnLineas],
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
          !idsEnOtrasLineas.has(producto.id) ||
          producto.id === lineaActual?.productoId,
      );
    },
    [lineas, productosMercaderia],
  );

  function applyCompraToState(compra: Compra) {
    setCompraActual(compra);
    setNumero(compra.numero);
    setEstado(compra.estado);
    setProveedorId(compra.proveedorId);
    setUbicacionDestinoId(compra.ubicacionDestinoId);
    setFecha(compra.fecha.slice(0, 10));
    setDescuento(String(compra.descuento));
    setDescuentoPorcentaje(String(compra.descuentoPorcentaje ?? 0));
    setObservaciones(compra.observaciones ?? '');
    setEditUnlocked(false);
    setLineas(
      compra.detalles
        .filter((d) => d.tipoLinea === 'MERCADERIA' || !d.tipoLinea)
        .map((detalle) => ({
          key: detalle.id ?? crypto.randomUUID(),
          productoId: detalle.productoId,
          cantidad: String(Math.trunc(detalle.cantidad)),
          precioUnitario: String(detalle.precioUnitario),
        })),
    );
    setEnvasesCompradosGuardados(
      compra.detalles
        .filter((d) => d.tipoLinea === 'ENVASE_COMPRADO')
        .map((detalle) => ({
          productoId: detalle.productoId,
          cantidad: detalle.cantidad,
          precioUnitario: detalle.precioUnitario,
        })),
    );
    setCreditoNotasGuardado(compra.creditoNotas ?? 0);
    setUsarCredito((compra.creditoNotas ?? 0) > 0);
    setDiferencias(compra.diferencias ?? []);
  }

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
          setProveedorId(proveedoresData[0]?.id ?? '');
          setUbicacionDestinoId(ubicacionesData[0]?.id ?? '');
          setLineas([emptyLinea()]);
        } else if (id) {
          const compra = await comprasService.get(id);
          applyCompraToState(compra);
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

  const proveedorCredito =
    proveedores.find((proveedor) => proveedor.id === proveedorId)?.credito ?? 0;

  const lineasEnvasesComprados = useMemo(() => {
    if (readonly && envasesCompradosGuardados.length > 0) {
      return envasesCompradosGuardados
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

    return calcularEnvasesCompradosDesdeMercaderia(
      lineas,
      productosMercaderia,
      productosEnvases,
    );
  }, [
    lineas,
    productosMercaderia,
    productosEnvases,
    readonly,
    envasesCompradosGuardados,
  ]);

  function getPrecioMercaderia(linea: LineaForm): number {
    if (readonly || editUnlocked) {
      return Number(linea.precioUnitario) || 0;
    }

    return (
      productosMercaderia.find((producto) => producto.id === linea.productoId)
        ?.precioCompra ?? 0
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

    const lineasEnvasesCompradosTotales = lineasEnvasesComprados.map((linea) => ({
      cantidad: linea.cantidad,
      precioUnitarioConIva: linea.precioUnitario,
      esProducto: false,
    }));

    const preview = calcularTotalesDocumento(
      [...lineasMercaderia, ...lineasEnvasesCompradosTotales],
      [],
      descuentoMontoNumero,
      descuentoPorcentajeNumero,
      ivaPorcentaje,
      0,
    );

    const creditoNotas = readonly || editUnlocked
      ? creditoNotasGuardado
      : usarCredito && !compraHistorica
        ? calcularCreditoNotasAplicable(
            preview.subtotalMercaderia,
            preview.creditoEnvases,
            proveedorCredito,
          )
        : 0;

    return calcularTotalesDocumento(
      [...lineasMercaderia, ...lineasEnvasesCompradosTotales],
      [],
      descuentoMontoNumero,
      descuentoPorcentajeNumero,
      ivaPorcentaje,
      creditoNotas,
    );
  }, [
    lineas,
    lineasEnvasesComprados,
    productosMercaderia,
    descuentoMontoNumero,
    descuentoPorcentajeNumero,
    ivaPorcentaje,
    proveedorCredito,
    creditoNotasGuardado,
    usarCredito,
    compraHistorica,
    editUnlocked,
    readonly,
  ]);

  function buildPayload(esHistorica = false): CompraPayload {
    const lineasConProducto = lineas.filter((linea) => linea.productoId);

    return {
      proveedorId,
      ubicacionDestinoId,
      fecha,
      descuento: Number(descuento) || 0,
      descuentoPorcentaje: Number(descuentoPorcentaje) || 0,
      observaciones: observaciones.trim() || undefined,
      usarCredito: esHistorica ? false : usarCredito,
      ...(esHistorica ? { compraHistorica: true } : {}),
      detalles: [
        ...lineasConProducto.map((linea) => ({
          productoId: linea.productoId,
          cantidad: parseCantidadEntera(linea.cantidad),
          precioUnitario: getPrecioMercaderia(linea),
          tipoLinea: 'MERCADERIA' as const,
        })),
        ...lineasEnvasesComprados.map((linea) => ({
          productoId: linea.productoId,
          cantidad: linea.cantidad,
          precioUnitario: linea.precioUnitario,
          tipoLinea: 'ENVASE_COMPRADO' as const,
        })),
      ],
    };
  }

  function assertTieneProductos(): boolean {
    if (lineas.some((linea) => linea.productoId)) {
      return true;
    }

    setError('Agregá al menos un producto antes de guardar la compra.');
    return false;
  }

  async function handleSave() {
    setSaving(true);
    setError(null);

    try {
      if (!assertTieneProductos()) {
        return;
      }

      const payload = buildPayload();

      if (isNew) {
        const compra = await comprasService.create(payload);
        navigate(`/compras/${compra.id}`, { replace: true });
      } else if (id) {
        const compra = await comprasService.update(id, payload);
        applyCompraToState(compra);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo guardar la compra',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleCancelarEdicion() {
    if (!id) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const compra = await comprasService.get(id);
      applyCompraToState(compra);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cancelar la edición',
      );
      setEditUnlocked(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleRestaurarRecibida() {
    if (!id) {
      return;
    }

    if (
      !window.confirm(
        '¿Restaurar esta compra cancelada como recibida? Se volverán a impactar stock y cuenta corriente según corresponda.',
      )
    ) {
      return;
    }

    setRestaurando(true);
    setError(null);

    try {
      if (!assertTieneProductos()) {
        return;
      }

      // Persistir cambios del formulario antes de restaurar.
      await comprasService.update(id, buildPayload());
      const compra = await comprasService.restaurarRecibida(id);
      applyCompraToState(compra);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo restaurar la compra como recibida',
      );
    } finally {
      setRestaurando(false);
    }
  }

  async function handleSaveHistorica() {
    setSaving(true);
    setError(null);

    try {
      if (!assertTieneProductos()) {
        return;
      }

      const compra = await comprasService.create(buildPayload(true));
      navigate(`/compras/${compra.id}`, { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo registrar la compra histórica',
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

  async function handleSolicitar() {
    if (!id) {
      return;
    }

    setSolicitando(true);
    setError(null);

    try {
      if (!assertTieneProductos()) {
        return;
      }

      await comprasService.update(id, buildPayload());
      const compra = await comprasService.solicitar(id);
      applyCompraToState(compra);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo solicitar la compra',
      );
    } finally {
      setSolicitando(false);
    }
  }

  async function handleRecibir(payload: RecibirCompraPayload) {
    if (!id) {
      return;
    }

    setRecibiendo(true);
    setError(null);

    try {
      const compra = await comprasService.recibir(id, payload);
      applyCompraToState(compra);
      setRecibirModalOpen(false);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo recibir la compra',
      );
    } finally {
      setRecibiendo(false);
    }
  }

  async function handleCancelar() {
    if (!id) {
      return;
    }

    const mensaje =
      estado === 'SOLICITADA'
        ? '¿Cancelar esta compra solicitada? Se revertirá el crédito aplicado.'
        : '¿Cancelar este borrador de compra?';

    if (!window.confirm(mensaje)) {
      return;
    }

    setCancelando(true);
    setError(null);

    try {
      await comprasService.cancelar(id);
      navigate('/compras');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo cancelar la compra',
      );
    } finally {
      setCancelando(false);
    }
  }

  function addLinea() {
    if (productosParaNuevaLinea.length === 0) {
      return;
    }

    setLineas((current) => [...current, emptyLinea()]);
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
    if (!productoId) {
      updateLinea(key, {
        productoId: '',
        precioUnitario: '0',
      });
      return;
    }

    const producto = productosMercaderia.find((item) => item.id === productoId);
    updateLinea(key, {
      productoId,
      ...(producto
        ? { precioUnitario: String(producto.precioCompra) }
        : {}),
    });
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

  const fechaRecepcionLabel = compraActual?.fechaRecepcion
    ? formatFecha(compraActual.fechaRecepcion)
    : null;

  return (
    <>
      <PageHeader
        title={isNew ? 'Nueva compra' : `Compra ${numero ?? ''}`}
        description="Borrador, solicitud a proveedor y recepción"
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
        <div className="mb-3 d-flex flex-wrap gap-2 align-items-center">
          <span
            className={`badge ${ESTADO_COMPRA_BADGE[estado as keyof typeof ESTADO_COMPRA_BADGE] ?? 'text-bg-secondary'}`}
          >
            {ESTADO_COMPRA_LABELS[estado as keyof typeof ESTADO_COMPRA_LABELS] ?? estado}
          </span>
          {fechaRecepcionLabel ? (
            <span className="badge text-bg-light text-dark border">
              Recibida el {fechaRecepcionLabel}
            </span>
          ) : null}
          {compraActual?.esHistorica ? (
            <span className="badge text-bg-info">Histórica</span>
          ) : null}
          {isAdmin &&
          (estado === 'SOLICITADA' ||
            estado === 'RECIBIDA' ||
            estado === 'CANCELADA') &&
          !editUnlocked ? (
            <button
              type="button"
              className="btn btn-sm btn-outline-primary ms-auto"
              onClick={() => setEditUnlocked(true)}
            >
              <i className="bi bi-pencil me-1" />
              Modificar
            </button>
          ) : null}
          {editUnlocked ? (
            <span className="badge text-bg-warning text-dark ms-auto">
              Modo edición
            </span>
          ) : null}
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
                onChange={(e) => {
                  setProveedorId(e.target.value);
                  setUsarCredito(true);
                }}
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

            <div className="col-md-2">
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

            <div className="col-md-2">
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

            <div className="col-md-2">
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

            <div className="col-md-2">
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

            <div className="col-md-12">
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

            {isNew ? (
              <div className="col-md-12">
                <div className="form-check">
                  <input
                    id="compraHistorica"
                    type="checkbox"
                    className="form-check-input"
                    checked={compraHistorica}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setCompraHistorica(checked);
                      if (checked) {
                        setUsarCredito(false);
                      }
                    }}
                  />
                  <label htmlFor="compraHistorica" className="form-check-label">
                    Compra histórica
                  </label>
                </div>
                <p className="form-text text-muted small mb-0">
                  Registra la compra como recibida y pagada en la fecha indicada.
                  El stock ingresado se da de baja el mismo día (ya vendido).
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-4 app-data-table-card">
        <div className="card-header">
          <span className="fw-semibold">Productos</span>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Producto</th>
                <th style={{ width: 120 }}>Cantidad</th>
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
                const opcionesProducto = getProductosParaLinea(linea.key);

                return (
                  <tr key={linea.key}>
                    <td>
                      <ProductoSearchSelect
                        value={linea.productoId}
                        options={opcionesProducto}
                        disabled={readonly}
                        placeholder="Seleccionar producto..."
                        onChange={(productoId) =>
                          onProductoChange(linea.key, productoId)
                        }
                      />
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
                        disabled={readonly || !linea.productoId}
                      />
                    </td>
                    <td className="text-end">
                      {linea.productoId ? formatMoneda(precioUnitario) : '—'}
                    </td>
                    <td className="text-end">
                      {linea.productoId ? formatMoneda(subtotalLinea) : '—'}
                    </td>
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
        {!readonly ? (
          <div className="card-footer bg-transparent border-top-0 pt-2 d-flex justify-content-end">
            <button
              type="button"
              className="btn btn-sm btn-outline-primary"
              onClick={addLinea}
              disabled={productosParaNuevaLinea.length === 0}
            >
              <i className="bi bi-plus-lg me-1" />
              Agregar línea
            </button>
          </div>
        ) : null}
      </div>

      {lineasEnvasesComprados.length > 0 ? (
        <div className="card border-0 shadow-sm mb-4 app-data-table-card">
          <div className="card-header">
            <span className="fw-semibold">Envases comprados</span>
          </div>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Envase</th>
                  <th style={{ width: 120 }}>Cantidad</th>
                  <th style={{ width: 140 }}>Precio compra s/IVA</th>
                  <th className="text-end" style={{ width: 120 }}>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {lineasEnvasesComprados.map((linea) => {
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
          <span className="fw-semibold">Crédito del proveedor</span>
          {!readonly ? (
            <Link to="/notas-credito" className="btn btn-sm btn-outline-primary">
              Ver notas de crédito
            </Link>
          ) : null}
        </div>
        <div className="card-body">
          {!readonly && !compraHistorica && estado === 'BORRADOR' ? (
            <div className="form-check mb-3">
              <input
                id="usarCredito"
                type="checkbox"
                className="form-check-input"
                checked={usarCredito}
                onChange={(e) => setUsarCredito(e.target.checked)}
                disabled={proveedorCredito <= 0}
              />
              <label htmlFor="usarCredito" className="form-check-label">
                Utilizar crédito del proveedor en esta compra
              </label>
            </div>
          ) : null}
          <div className="d-flex flex-wrap justify-content-between gap-3">
            <div>
              <div className="text-muted small">Saldo disponible (s/IVA)</div>
              <div className="fw-semibold">
                {formatMoneda(proveedorCredito)}
              </div>
            </div>
            <div className="text-end">
              <div className="text-muted small">
                Crédito aplicado en esta compra (s/IVA)
              </div>
              <div className="fw-semibold text-success">
                {totales.creditoNotas > 0
                  ? `−${formatMoneda(totales.creditoNotas)}`
                  : formatMoneda(0)}
              </div>
            </div>
          </div>
          {!readonly &&
          usarCredito &&
          proveedorCredito > 0 &&
          totales.creditoNotas === 0 ? (
            <p className="text-muted small mb-0 mt-3">
              El proveedor tiene crédito, pero esta compra no alcanza el monto
              mínimo para aplicarlo.
            </p>
          ) : null}
          {!readonly && proveedorCredito === 0 ? (
            <p className="text-muted small mb-0 mt-3">
              Este proveedor no tiene crédito disponible. Confirmá notas de
              crédito en{' '}
              <Link to="/notas-credito">Notas de crédito</Link> para sumar
              saldo.
            </p>
          ) : null}
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-footer">
          <div className="d-flex flex-column align-items-end gap-1">
            <div>
              Subtotal productos (s/IVA):{' '}
              {formatMoneda(totales.subtotalProductos)}
            </div>
            {totales.subtotalEnvasesComprados > 0 ? (
              <div>
                Envases comprados (s/IVA):{' '}
                {formatMoneda(totales.subtotalEnvasesComprados)}
              </div>
            ) : null}
            {totales.creditoNotas > 0 ? (
              <div className="text-success">
                Crédito por notas (s/IVA): −{formatMoneda(totales.creditoNotas)}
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
              Total a pagar: {formatMoneda(totales.total)}
            </div>
          </div>
        </div>
      </div>

      {diferencias.length > 0 ? (
        <div className="card border-0 shadow-sm mb-4 app-data-table-card">
          <div className="card-header">
            <span className="fw-semibold">Diferencias en la recepción</span>
          </div>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th style={{ width: 100 }}>Cantidad</th>
                  <th style={{ width: 140 }}>Motivo</th>
                  <th>Observaciones</th>
                </tr>
              </thead>
              <tbody>
                {diferencias.map((diferencia) => (
                  <tr key={diferencia.id}>
                    <td>
                      {diferencia.productoCodigo} — {diferencia.productoNombre}
                    </td>
                    <td>{diferencia.cantidad}</td>
                    <td>{MOTIVO_DIFERENCIA_LABELS[diferencia.motivo]}</td>
                    <td>{diferencia.observaciones ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {!readonly ? (
        <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center">
          {estado === 'BORRADOR' ? (
            <button
              type="button"
              className="btn btn-outline-danger"
              onClick={() => void handleEliminar()}
              disabled={saving || solicitando || deleting || cancelando}
            >
              {deleting ? 'Eliminando...' : 'Eliminar borrador'}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => void handleCancelarEdicion()}
              disabled={
                saving || solicitando || deleting || cancelando || restaurando
              }
            >
              Cancelar edición
            </button>
          )}
          <div className="d-flex gap-2 ms-auto">
            {estado === 'BORRADOR' && !compraHistorica ? (
              <button
                type="button"
                className="btn btn-outline-primary"
                onClick={() => void handleSave()}
                disabled={saving || solicitando || deleting || cancelando}
              >
                {saving ? 'Guardando...' : 'Guardar borrador'}
              </button>
            ) : null}
            {estado === 'BORRADOR' && compraHistorica ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void handleSaveHistorica()}
                disabled={saving || solicitando || deleting || cancelando}
              >
                {saving ? 'Registrando...' : 'Registrar compra histórica'}
              </button>
            ) : null}
            {editUnlocked ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void handleSave()}
                disabled={
                  saving ||
                  solicitando ||
                  deleting ||
                  cancelando ||
                  restaurando
                }
              >
                {saving ? 'Guardando...' : 'Guardar cambios'}
              </button>
            ) : null}
            {editUnlocked && estado === 'CANCELADA' ? (
              <button
                type="button"
                className="btn btn-success"
                onClick={() => void handleRestaurarRecibida()}
                disabled={
                  saving ||
                  solicitando ||
                  deleting ||
                  cancelando ||
                  restaurando
                }
              >
                {restaurando
                  ? 'Restaurando...'
                  : 'Restaurar como recibida'}
              </button>
            ) : null}
            {estado === 'BORRADOR' && !isNew && !compraHistorica ? (
              <button
                type="button"
                className="btn btn-warning"
                onClick={() => void handleSolicitar()}
                disabled={saving || solicitando || deleting || cancelando}
              >
                {solicitando ? 'Solicitando...' : 'Solicitar pedido'}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {estado === 'SOLICITADA' && canEdit && !editUnlocked ? (
        <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mt-3">
          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={() => void handleCancelar()}
            disabled={cancelando || recibiendo}
          >
            {cancelando ? 'Cancelando...' : 'Cancelar solicitud'}
          </button>
          <button
            type="button"
            className="btn btn-success"
            onClick={() => setRecibirModalOpen(true)}
            disabled={cancelando || recibiendo}
          >
            Marcar como recibida
          </button>
        </div>
      ) : null}

      {compraActual && recibirModalOpen ? (
        <RecibirCompraModal
          show={recibirModalOpen}
          compra={compraActual}
          submitting={recibiendo}
          onClose={() => setRecibirModalOpen(false)}
          onConfirm={(payload) => void handleRecibir(payload)}
        />
      ) : null}
    </>
  );
}
