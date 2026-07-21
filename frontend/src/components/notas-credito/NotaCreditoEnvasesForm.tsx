import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { canWriteCatalogo } from '../../lib/permissions';
import { ApiError } from '../../services/api';
import { notasCreditoProveedorService } from '../../services/notas-credito-proveedor.service';
import type { Producto } from '../../services/productos.service';
import { productosService } from '../../services/productos.service';
import type {
  ProveedorOption,
  UbicacionOption,
} from '../../types/nota-credito-proveedor';
import {
  ESTADO_NOTA_CREDITO_BADGE,
  ESTADO_NOTA_CREDITO_LABELS,
  formatMoneda,
} from '../../types/nota-credito-proveedor';
import { isCategoriaBotellas } from '../../types/detalle-linea';
import { formatProductoOption } from '../../types/producto';
import { getBotellasFijas } from '../../utils/envase-producto';
import { sanitizeCantidadEntera } from '../../utils/cantidad';
import { useImpuestosIva } from '../../hooks/useImpuestosIva';
import { precioSinIva, subtotalLineaNeto } from '../../utils/impuestos';
import { calcularTotalesNotaCredito } from '../../utils/nota-credito-totales';
import { todayIsoDate } from '../../utils/fecha';

interface LineaCantidad {
  productoId: string;
  cantidad: string;
}

interface NotaCreditoEnvasesFormProps {
  notaId?: string;
  initialProveedorId?: string;
  lockProveedor?: boolean;
  embedded?: boolean;
  onCancel?: () => void;
}

export function NotaCreditoEnvasesForm({
  notaId,
  initialProveedorId,
  lockProveedor = false,
  embedded = false,
  onCancel,
}: NotaCreditoEnvasesFormProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canEdit = canWriteCatalogo(user?.rol);
  const isNew = !notaId;

  const [proveedores, setProveedores] = useState<ProveedorOption[]>([]);
  const [ubicaciones, setUbicaciones] = useState<UbicacionOption[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [proveedorId, setProveedorId] = useState(initialProveedorId ?? '');
  const [ubicacionId, setUbicacionId] = useState('');
  const [fecha, setFecha] = useState(todayIsoDate());
  const [numeroBodega, setNumeroBodega] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [lineas, setLineas] = useState<LineaCantidad[]>([]);
  const [estado, setEstado] = useState<string>('BORRADOR');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const readonly = !canEdit || estado !== 'BORRADOR';
  const ivaPorcentaje = useImpuestosIva();

  const productosEnvases = useMemo(
    () => productos.filter((p) => isCategoriaBotellas(p.categoriaNombre)),
    [productos],
  );

  const botellasFijas = useMemo(
    () => getBotellasFijas(productosEnvases),
    [productosEnvases],
  );

  useEffect(() => {
    async function loadCatalogos() {
      setLoading(true);
      setError(null);

      try {
        const [proveedoresData, ubicacionesData, productosData] =
          await Promise.all([
            notasCreditoProveedorService.listProveedores(),
            notasCreditoProveedorService.listUbicaciones(),
            productosService.list(),
          ]);

        setProveedores(proveedoresData);
        setUbicaciones(ubicacionesData);
        const activos = productosData.filter((p) => p.activo);
        setProductos(activos);

        const botellas = getBotellasFijas(
          activos.filter((p) => isCategoriaBotellas(p.categoriaNombre)),
        );

        if (isNew) {
          const proveedorInicial =
            initialProveedorId &&
            proveedoresData.some((p) => p.id === initialProveedorId)
              ? initialProveedorId
              : (proveedoresData[0]?.id ?? '');
          setProveedorId(proveedorInicial);
          setUbicacionId(ubicacionesData[0]?.id ?? '');
          setLineas(
            botellas.map((producto) => ({
              productoId: producto.id,
              cantidad: '0',
            })),
          );
        } else if (notaId) {
          const nota = await notasCreditoProveedorService.get(notaId);
          setEstado(nota.estado);
          setProveedorId(nota.proveedorId);
          setUbicacionId(nota.ubicacionId ?? '');
          setFecha(nota.fecha.slice(0, 10));
          setNumeroBodega(nota.numeroBodega ?? '');
          setObservaciones(nota.observaciones ?? '');
          setLineas(
            botellas.map((producto) => {
              const detalle = nota.detalles.find(
                (item) => item.productoId === producto.id,
              );
              return {
                productoId: producto.id,
                cantidad: String(Math.trunc(detalle?.cantidad ?? 0)),
              };
            }),
          );
        }
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : 'No se pudo cargar la nota de crédito',
        );
      } finally {
        setLoading(false);
      }
    }

    void loadCatalogos();
  }, [notaId, isNew, initialProveedorId]);

  const totales = useMemo(() => {
    const detalles = lineas
      .map((linea) => {
        const producto = botellasFijas.find((item) => item.id === linea.productoId);
        const cantidad = Number(linea.cantidad) || 0;
        const precioUnitario = producto?.precioDeposito ?? 0;

        return { cantidad, precioUnitario };
      })
      .filter((linea) => linea.cantidad > 0);

    return calcularTotalesNotaCredito(detalles, ivaPorcentaje);
  }, [lineas, botellasFijas, ivaPorcentaje]);

  function buildUpdatePayload() {
    return {
      proveedorId,
      fecha,
      ubicacionId,
      numeroBodega: numeroBodega.trim() || undefined,
      observaciones: observaciones.trim() || undefined,
      detalles: lineas
        .map((linea) => ({
          productoId: linea.productoId,
          cantidad: Number(linea.cantidad) || 0,
        }))
        .filter((linea) => linea.cantidad > 0),
    };
  }

  function buildCreatePayload() {
    return {
      ...buildUpdatePayload(),
      tipo: 'ENVASES' as const,
    };
  }

  function handleCancel() {
    if (onCancel) {
      onCancel();
      return;
    }

    navigate('/notas-credito');
  }

  async function handleSave() {
    setSaving(true);
    setError(null);

    try {
      if (isNew) {
        const nota = await notasCreditoProveedorService.create(buildCreatePayload());
        navigate(`/notas-credito/envases/${nota.id}`, { replace: true });
      } else if (notaId) {
        await notasCreditoProveedorService.update(notaId, buildUpdatePayload());
        const nota = await notasCreditoProveedorService.get(notaId);
        setEstado(nota.estado);
        setNumeroBodega(nota.numeroBodega ?? '');
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo guardar la nota de crédito',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleEliminar() {
    const mensaje = isNew
      ? '¿Descartar esta nota de crédito sin guardar?'
      : '¿Eliminar este borrador de nota de crédito? Esta acción no se puede deshacer.';

    if (!window.confirm(mensaje)) {
      return;
    }

    if (isNew) {
      handleCancel();
      return;
    }

    if (!notaId) {
      return;
    }

    setDeleting(true);
    setError(null);

    try {
      await notasCreditoProveedorService.remove(notaId);
      navigate('/notas-credito');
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
    if (!notaId) {
      return;
    }

    setConfirming(true);
    setError(null);

    try {
      await notasCreditoProveedorService.update(notaId, buildUpdatePayload());
      await notasCreditoProveedorService.confirmar(notaId);
      navigate('/notas-credito');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo confirmar la nota de crédito',
      );
    } finally {
      setConfirming(false);
    }
  }

  function updateCantidad(productoId: string, value: string) {
    const sanitized = sanitizeCantidadEntera(value);

    setLineas((current) =>
      current.map((linea) =>
        linea.productoId === productoId
          ? { ...linea, cantidad: sanitized || '0' }
          : linea,
      ),
    );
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
      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      {!isNew && !embedded ? (
        <div className="mb-3">
          <span
            className={`badge ${ESTADO_NOTA_CREDITO_BADGE[estado as keyof typeof ESTADO_NOTA_CREDITO_BADGE] ?? 'text-bg-secondary'}`}
          >
            {ESTADO_NOTA_CREDITO_LABELS[estado as keyof typeof ESTADO_NOTA_CREDITO_LABELS] ?? estado}
          </span>
        </div>
      ) : null}

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-3">
              <label htmlFor="proveedor" className="form-label">
                Proveedor
              </label>
              <select
                id="proveedor"
                className="form-select"
                value={proveedorId}
                onChange={(e) => setProveedorId(e.target.value)}
                disabled={readonly || lockProveedor || proveedores.length === 0}
                required
              >
                {proveedores.length === 0 ? (
                  <option value="">Sin proveedores disponibles</option>
                ) : (
                  proveedores.map((proveedor) => (
                    <option key={proveedor.id} value={proveedor.id}>
                      {proveedor.codigo} — {proveedor.razonSocial}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="col-md-3">
              <label htmlFor="ubicacion" className="form-label">
                Ubicación origen
              </label>
              <select
                id="ubicacion"
                className="form-select"
                value={ubicacionId}
                onChange={(e) => setUbicacionId(e.target.value)}
                disabled={readonly}
                required
              >
                {ubicaciones.map((ubicacion) => (
                  <option key={ubicacion.id} value={ubicacion.id}>
                    {ubicacion.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-3">
              <label htmlFor="numeroBodega" className="form-label">
                Nº nota de crédito (bodega)
              </label>
              <input
                id="numeroBodega"
                className="form-control"
                value={numeroBodega}
                onChange={(e) => setNumeroBodega(e.target.value)}
                disabled={readonly}
                placeholder="Número asignado por la bodega"
              />
            </div>

            <div className="col-md-3">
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
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-4 app-data-table-card">
        <div className="card-header">
          <span className="fw-semibold">Envases devueltos</span>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Envase</th>
                <th style={{ width: 120 }}>Cantidad</th>
                <th style={{ width: 140 }}>Precio depósito s/IVA</th>
                <th className="text-end" style={{ width: 120 }}>
                  Subtotal
                </th>
              </tr>
            </thead>
            <tbody>
              {lineas.map((linea) => {
                const producto = botellasFijas.find(
                  (item) => item.id === linea.productoId,
                );
                if (!producto) {
                  return null;
                }

                const precioConIva = producto.precioDeposito ?? 0;
                const precioUnitario = precioSinIva(precioConIva, ivaPorcentaje);
                const subtotalLinea = subtotalLineaNeto(
                  Number(linea.cantidad) || 0,
                  precioConIva,
                  ivaPorcentaje,
                );

                return (
                  <tr key={linea.productoId}>
                    <td>
                      {formatProductoOption(producto.codigo, producto)}
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        className="form-control form-control-sm"
                        value={linea.cantidad}
                        onChange={(e) =>
                          updateCantidad(linea.productoId, e.target.value)
                        }
                        disabled={readonly}
                      />
                    </td>
                    <td className="text-end">{formatMoneda(precioUnitario)}</td>
                    <td className="text-end">{formatMoneda(subtotalLinea)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="card-footer">
          <div className="d-flex flex-column align-items-end gap-1">
            <div>Subtotal (s/IVA): {formatMoneda(totales.subtotal)}</div>
            <div>
              IVA ({ivaPorcentaje}%): {formatMoneda(totales.montoIva)}
            </div>
            <div className="fw-semibold fs-5">
              Total nota de crédito: {formatMoneda(totales.total)}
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
            {deleting ? 'Eliminando...' : isNew ? 'Cancelar' : 'Eliminar borrador'}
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
                {confirming ? 'Confirmando...' : 'Confirmar nota de crédito'}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
