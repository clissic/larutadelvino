import { useCallback, useEffect, useState } from 'react';
import { MovimientoFormModal } from '../components/stock/MovimientoFormModal';
import { MovimientosTable } from '../components/stock/MovimientosTable';
import { StockActualTable } from '../components/stock/StockActualTable';
import { TransferenciasPanel } from '../components/stock/TransferenciasPanel';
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
  const [movementToEdit, setMovementToEdit] = useState<MovimientoStockItem | null>(
    null,
  );
  const [movementToDelete, setMovementToDelete] =
    useState<MovimientoStockItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    'actual' | 'movimientos' | 'transferencias'
  >('actual');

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

  async function handleCreateMovimiento(payloads: MovimientoPayload[]) {
    setSaving(true);
    setError(null);

    try {
      for (const payload of payloads) {
        await stockService.createMovimiento(payload);
      }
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

  async function handleUpdateMovimiento(id: string, payload: MovimientoPayload) {
    setSaving(true);
    setError(null);

    try {
      await stockService.updateMovimiento(id, payload);
      setMovementToEdit(null);
      await loadData();
      setActiveTab('movimientos');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo modificar el movimiento',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMovimiento() {
    if (!movementToDelete) {
      return;
    }

    setDeletingId(movementToDelete.id);
    setError(null);

    try {
      await stockService.deleteMovimiento(movementToDelete.id);
      setMovementToDelete(null);
      await loadData();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo eliminar el movimiento',
      );
    } finally {
      setDeletingId(null);
    }
  }

  function openCreateModal() {
    setMovementToEdit(null);
    setModalOpen(true);
  }

  function closeMovimientoModal() {
    if (!saving) {
      setModalOpen(false);
      setMovementToEdit(null);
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
            onClick={openCreateModal}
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
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'transferencias' ? 'active' : ''}`}
            onClick={() => setActiveTab('transferencias')}
          >
            Transferencias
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
      ) : activeTab === 'movimientos' ? (
        <MovimientosTable
          movimientos={movimientos}
          canEdit={canEdit}
          onEdit={(movimiento) => {
            setMovementToEdit(movimiento);
            setModalOpen(false);
          }}
          onDelete={setMovementToDelete}
          deletingId={deletingId}
        />
      ) : (
        <TransferenciasPanel
          productos={productos}
          ubicaciones={ubicaciones}
          canEdit={canEdit}
        />
      )}

      <MovimientoFormModal
        show={modalOpen || movementToEdit !== null}
        productos={productos}
        ubicaciones={ubicaciones}
        saving={saving}
        movementToEdit={movementToEdit}
        onClose={closeMovimientoModal}
        onSubmit={handleCreateMovimiento}
        onSubmitEdit={handleUpdateMovimiento}
      />

      {movementToDelete ? (
        <>
          <div className="modal-backdrop fade show" />
          <div className="modal fade show d-block" tabIndex={-1} role="dialog">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <div className="modal-header">
                  <h2 className="modal-title h5">Eliminar movimiento</h2>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() =>
                      !deletingId && setMovementToDelete(null)
                    }
                    disabled={Boolean(deletingId)}
                    aria-label="Cerrar"
                  />
                </div>
                <div className="modal-body">
                  <p className="mb-2">
                    ¿Eliminar el movimiento de{' '}
                    <strong>{movementToDelete.productoNombre}</strong> en{' '}
                    <strong>{movementToDelete.ubicacionNombre}</strong>?
                  </p>
                  <p className="text-muted mb-0">
                    Se revertirá el impacto en stock (
                    {movementToDelete.cantidad > 0 ? 'restará' : 'sumará'}{' '}
                    {Math.abs(movementToDelete.cantidad)} unidades).
                  </p>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setMovementToDelete(null)}
                    disabled={Boolean(deletingId)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => void handleDeleteMovimiento()}
                    disabled={Boolean(deletingId)}
                  >
                    {deletingId ? 'Eliminando...' : 'Eliminar'}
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
