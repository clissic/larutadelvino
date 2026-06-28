import { useCallback, useEffect, useMemo, useState } from 'react';
import { ProductoFormModal } from '../components/productos/ProductoFormModal';
import { ProductosFilters } from '../components/productos/ProductosFilters';
import { ProductosTable } from '../components/productos/ProductosTable';
import {
  EMPTY_PRODUCTO_FILTERS,
  filterProductos,
  hasActiveProductoFilters,
  type ProductoTableFilters,
} from '../components/productos/productoTableFilters';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { useAuth } from '../context/AuthContext';
import { canWriteCatalogo } from '../lib/permissions';
import { ApiError } from '../services/api';
import {
  productosService,
  type Producto,
  type ProductoPayload,
} from '../services/productos.service';
import { categoriasService, type Categoria } from '../services/categorias.service';
import { proveedoresService, type Proveedor } from '../services/proveedores.service';
import { formatNombreProducto } from '../types/producto';

export function ProductosPage() {
  const { user } = useAuth();
  const canEdit = canWriteCatalogo(user?.rol);

  const [productos, setProductos] = useState<Producto[]>([]);
  const [bodegas, setBodegas] = useState<Proveedor[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Producto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Producto | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters] = useState<ProductoTableFilters>(
    EMPTY_PRODUCTO_FILTERS,
  );

  const filteredProductos = useMemo(
    () => filterProductos(productos, filters),
    [productos, filters],
  );

  const loadProductos = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [productosData, proveedoresData, categoriasData] = await Promise.all([
        productosService.list(),
        proveedoresService.list(),
        categoriasService.list(),
      ]);
      setProductos(productosData);
      setCategorias(categoriasData);
      setBodegas(
        proveedoresData.filter((p) => p.tipo === 'BODEGA' && p.activo),
      );
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudieron cargar los productos',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFormData = useCallback(async () => {
    try {
      const [proveedoresData, categoriasData] = await Promise.all([
        proveedoresService.list(),
        categoriasService.list(),
      ]);
      setBodegas(
        proveedoresData.filter((p) => p.tipo === 'BODEGA' && p.activo),
      );
      setCategorias(categoriasData);
    } catch {
      // Si falla, se mantiene la lista previa.
    }
  }, []);

  useEffect(() => {
    void loadProductos();
  }, [loadProductos]);

  function openCreate() {
    void loadFormData();
    setSelected(null);
    setModalOpen(true);
  }

  function openEdit(producto: Producto) {
    void loadFormData();
    setSelected(producto);
    setModalOpen(true);
  }

  async function handleSubmit(payload: ProductoPayload) {
    setSaving(true);
    setError(null);

    try {
      if (selected) {
        await productosService.update(selected.id, payload);
      } else {
        await productosService.create(payload);
      }

      setModalOpen(false);
      setSelected(null);
      await loadProductos();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo guardar el producto',
      );
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);
    setError(null);

    try {
      await productosService.remove(deleteTarget.id);
      setDeleteTarget(null);
      await loadProductos();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo eliminar el producto',
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader title="Productos" description="Catálogo de vinos y presentaciones">
        {canEdit ? (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-2" />
            Nuevo producto
          </button>
        ) : null}
      </PageHeader>

      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      ) : (
        <>
          <ProductosFilters
            productos={productos}
            filters={filters}
            onChange={setFilters}
          />
          <ProductosTable
            productos={filteredProductos}
            canEdit={canEdit}
            emptyMessage={
              productos.length > 0 && hasActiveProductoFilters(filters)
                ? 'No hay productos que coincidan con los filtros seleccionados.'
                : 'No hay productos cargados.'
            }
            onEdit={openEdit}
            onDelete={setDeleteTarget}
          />
        </>
      )}

      <ProductoFormModal
        show={modalOpen}
        producto={selected}
        bodegas={bodegas}
        categorias={categorias}
        saving={saving}
        onClose={() => {
          if (!saving) {
            setModalOpen(false);
            setSelected(null);
          }
        }}
        onSubmit={handleSubmit}
      />

      {deleteTarget ? (
        <>
          <div className="modal fade show d-block" tabIndex={-1} role="dialog">
            <div className="modal-dialog">
              <div className="modal-content">
                <div className="modal-header">
                  <h2 className="modal-title h5">Eliminar producto</h2>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setDeleteTarget(null)}
                    disabled={deleting}
                  />
                </div>
                <div className="modal-body">
                  ¿Confirmás la eliminación de{' '}
                  <strong>{formatNombreProducto(deleteTarget)}</strong>? Esta acción es un
                  borrado lógico.
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setDeleteTarget(null)}
                    disabled={deleting}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => void confirmDelete()}
                    disabled={deleting}
                  >
                    {deleting ? 'Eliminando...' : 'Eliminar'}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" />
        </>
      ) : null}
    </>
  );
}
