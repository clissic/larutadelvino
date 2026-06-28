import { useCallback, useEffect, useState } from 'react';
import { MovimientoFormModal } from '../components/stock/MovimientoFormModal';
import { MovimientosTable } from '../components/stock/MovimientosTable';
import { StockActualTable } from '../components/stock/StockActualTable';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { useAuth } from '../context/AuthContext';
import { canWriteCatalogo } from '../lib/permissions';
import { ApiError } from '../services/api';
import { productosService, type Producto } from '../services/productos.service';
import { stockService } from '../services/stock.service';
import type {
  MovimientoPayload,
  MovimientoStockItem,
  StockActualItem,
  StockFilters,
  TipoMovimientoStock,
  UbicacionOption,
} from '../types/stock';
import { TIPO_MOVIMIENTO_OPTIONS } from '../types/stock';
import { formatProductoOption } from '../types/producto';

export function StockPage() {
  const { user } = useAuth();
  const canEdit = canWriteCatalogo(user?.rol);

  const [stockActual, setStockActual] = useState<StockActualItem[]>([]);
  const [movimientos, setMovimientos] = useState<MovimientoStockItem[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [ubicaciones, setUbicaciones] = useState<UbicacionOption[]>([]);
  const [filters, setFilters] = useState<StockFilters>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'actual' | 'movimientos'>('actual');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [stockData, movimientosData, productosData, ubicacionesData] =
        await Promise.all([
          stockService.getStockActual(filters),
          stockService.listMovimientos(filters),
          productosService.list(),
          stockService.listUbicaciones(),
        ]);

      setStockActual(stockData);
      setMovimientos(movimientosData);
      setProductos(productosData.filter((p) => p.activo));
      setUbicaciones(ubicacionesData);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo cargar el stock',
      );
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleCreateMovimiento(payload: MovimientoPayload) {
    setSaving(true);
    setError(null);

    try {
      await stockService.createMovimiento(payload);
      setModalOpen(false);
      await loadData();
      setActiveTab('movimientos');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo registrar el movimiento',
      );
    } finally {
      setSaving(false);
    }
  }

  function updateFilter(key: keyof StockFilters, value: string) {
    setFilters((current) => ({
      ...current,
      [key]: value || undefined,
    }));
  }

  return (
    <>
      <PageHeader
        title="Stock"
        description="Inventario calculado a partir de movimientos"
      >
        {canEdit ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setModalOpen(true)}
            disabled={productos.length === 0 || ubicaciones.length === 0}
          >
            <i className="bi bi-plus-lg me-2" />
            Registrar movimiento
          </button>
        ) : null}
      </PageHeader>

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-4">
              <label htmlFor="filtroProducto" className="form-label">
                Producto
              </label>
              <select
                id="filtroProducto"
                className="form-select"
                value={filters.productoId ?? ''}
                onChange={(e) => updateFilter('productoId', e.target.value)}
              >
                <option value="">Todos</option>
                {productos.map((producto) => (
                  <option key={producto.id} value={producto.id}>
                    {formatProductoOption(producto.codigo, producto)}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-4">
              <label htmlFor="filtroUbicacion" className="form-label">
                Ubicación
              </label>
              <select
                id="filtroUbicacion"
                className="form-select"
                value={filters.ubicacionId ?? ''}
                onChange={(e) => updateFilter('ubicacionId', e.target.value)}
              >
                <option value="">Todas</option>
                {ubicaciones.map((ubicacion) => (
                  <option key={ubicacion.id} value={ubicacion.id}>
                    {ubicacion.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-4">
              <label htmlFor="filtroTipo" className="form-label">
                Tipo de movimiento
              </label>
              <select
                id="filtroTipo"
                className="form-select"
                value={filters.tipo ?? ''}
                onChange={(e) =>
                  updateFilter('tipo', e.target.value as TipoMovimientoStock)
                }
              >
                <option value="">Todos</option>
                {TIPO_MOVIMIENTO_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      <ul className="nav nav-tabs mb-3">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'actual' ? 'active' : ''}`}
            onClick={() => setActiveTab('actual')}
          >
            Stock actual
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'movimientos' ? 'active' : ''}`}
            onClick={() => setActiveTab('movimientos')}
          >
            Movimientos
          </button>
        </li>
      </ul>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      ) : activeTab === 'actual' ? (
        <StockActualTable items={stockActual} />
      ) : (
        <MovimientosTable movimientos={movimientos} />
      )}

      <MovimientoFormModal
        show={modalOpen}
        productos={productos}
        ubicaciones={ubicaciones}
        saving={saving}
        onClose={() => {
          if (!saving) {
            setModalOpen(false);
          }
        }}
        onSubmit={handleCreateMovimiento}
      />
    </>
  );
}
