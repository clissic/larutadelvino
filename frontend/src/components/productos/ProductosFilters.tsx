import { useMemo } from 'react';
import type { Producto } from '../../services/productos.service';
import {
  buildProductoFilterOptions,
  DESCRIPCION_SIN_VALOR,
  EMPTY_PRODUCTO_FILTERS,
  hasActiveProductoFilters,
  labelDescripcionFilter,
  labelEmbalajeFilter,
  labelPrecioFilter,
  labelPresentacionFilter,
  type ProductoTableFilters,
} from './productoTableFilters';

interface ProductosFiltersProps {
  productos: Producto[];
  filters: ProductoTableFilters;
  onChange: (filters: ProductoTableFilters) => void;
}

function updateFilter(
  filters: ProductoTableFilters,
  key: keyof ProductoTableFilters,
  value: string,
): ProductoTableFilters {
  return {
    ...filters,
    [key]: value,
  };
}

export function ProductosFilters({
  productos,
  filters,
  onChange,
}: ProductosFiltersProps) {
  const options = useMemo(
    () => buildProductoFilterOptions(productos),
    [productos],
  );

  const showClear = hasActiveProductoFilters(filters);
  const accordionId = 'productos-filtros-accordion';
  const collapseId = 'productos-filtros-collapse';

  return (
    <div className="card border-0 shadow-sm mb-4 app-data-table-card">
      <div className="accordion accordion-flush" id={accordionId}>
        <div className="accordion-item border-0 bg-transparent">
          <h2 className="accordion-header">
            <button
              className="accordion-button collapsed py-3"
              type="button"
              data-bs-toggle="collapse"
              data-bs-target={`#${collapseId}`}
              aria-expanded="false"
              aria-controls={collapseId}
            >
              <span className="me-2">Filtros</span>
              {showClear ? (
                <span className="badge text-bg-primary">Activos</span>
              ) : null}
            </button>
          </h2>
          <div
            id={collapseId}
            className="accordion-collapse collapse"
            data-bs-parent={`#${accordionId}`}
          >
            <div className="accordion-body pt-0">
              {showClear ? (
                <div className="d-flex justify-content-end mb-3">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => onChange(EMPTY_PRODUCTO_FILTERS)}
                  >
                    Limpiar filtros
                  </button>
                </div>
              ) : null}

              <div className="row g-3">
          <div className="col-6 col-md-4 col-xl-2">
            <label htmlFor="filtroCodigo" className="form-label">
              Código
            </label>
            <select
              id="filtroCodigo"
              className="form-select"
              value={filters.codigo}
              onChange={(e) =>
                onChange(updateFilter(filters, 'codigo', e.target.value))
              }
            >
              <option value="">Todos</option>
              {options.codigos.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-4 col-xl-4">
            <label htmlFor="filtroBodega" className="form-label">
              Bodega
            </label>
            <select
              id="filtroBodega"
              className="form-select"
              value={filters.proveedorNombre}
              onChange={(e) =>
                onChange(updateFilter(filters, 'proveedorNombre', e.target.value))
              }
            >
              <option value="">Todas</option>
              {options.bodegas.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-4 col-xl-3">
            <label htmlFor="filtroLinea" className="form-label">
              Línea
            </label>
            <select
              id="filtroLinea"
              className="form-select"
              value={filters.linea}
              onChange={(e) =>
                onChange(updateFilter(filters, 'linea', e.target.value))
              }
            >
              <option value="">Todas</option>
              {options.lineas.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-4 col-xl-3">
            <label htmlFor="filtroDescripcion" className="form-label">
              Descripción
            </label>
            <select
              id="filtroDescripcion"
              className="form-select"
              value={filters.descripcion}
              onChange={(e) =>
                onChange(updateFilter(filters, 'descripcion', e.target.value))
              }
            >
              <option value="">Todas</option>
              {options.tieneSinDescripcion ? (
                <option value={DESCRIPCION_SIN_VALOR}>
                  {labelDescripcionFilter(DESCRIPCION_SIN_VALOR)}
                </option>
              ) : null}
              {options.descripciones.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-4 col-xl-2">
            <label htmlFor="filtroCategoria" className="form-label">
              Categoría
            </label>
            <select
              id="filtroCategoria"
              className="form-select"
              value={filters.categoriaNombre}
              onChange={(e) =>
                onChange(updateFilter(filters, 'categoriaNombre', e.target.value))
              }
            >
              <option value="">Todas</option>
              {options.categorias.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-4 col-xl-2">
            <label htmlFor="filtroPresentacion" className="form-label">
              Presentación
            </label>
            <select
              id="filtroPresentacion"
              className="form-select"
              value={filters.presentacion}
              onChange={(e) =>
                onChange(updateFilter(filters, 'presentacion', e.target.value))
              }
            >
              <option value="">Todas</option>
              {options.presentaciones.map((value) => (
                <option key={value} value={value}>
                  {labelPresentacionFilter(value)}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-4 col-xl-2">
            <label htmlFor="filtroEmbalaje" className="form-label">
              Embalaje
            </label>
            <select
              id="filtroEmbalaje"
              className="form-select"
              value={filters.embalaje}
              onChange={(e) =>
                onChange(updateFilter(filters, 'embalaje', e.target.value))
              }
            >
              <option value="">Todos</option>
              {options.embalajes.map((value) => (
                <option key={value} value={value}>
                  {labelEmbalajeFilter(value)}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-4 col-xl-2">
            <label htmlFor="filtroPrecioCompra" className="form-label">
              Compra (IVA inc.)
            </label>
            <select
              id="filtroPrecioCompra"
              className="form-select"
              value={filters.precioCompra}
              onChange={(e) =>
                onChange(updateFilter(filters, 'precioCompra', e.target.value))
              }
            >
              <option value="">Todos</option>
              {options.preciosCompra.map((value) => (
                <option key={value} value={value}>
                  {labelPrecioFilter(value)}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-4 col-xl-2">
            <label htmlFor="filtroPrecioVenta" className="form-label">
              Venta (IVA inc.)
            </label>
            <select
              id="filtroPrecioVenta"
              className="form-select"
              value={filters.precioVenta}
              onChange={(e) =>
                onChange(updateFilter(filters, 'precioVenta', e.target.value))
              }
            >
              <option value="">Todos</option>
              {options.preciosVenta.map((value) => (
                <option key={value} value={value}>
                  {labelPrecioFilter(value)}
                </option>
              ))}
            </select>
          </div>

          <div className="col-6 col-md-4 col-xl-2">
            <label htmlFor="filtroEstado" className="form-label">
              Estado
            </label>
            <select
              id="filtroEstado"
              className="form-select"
              value={filters.activo}
              onChange={(e) =>
                onChange(updateFilter(filters, 'activo', e.target.value))
              }
            >
              <option value="">Todos</option>
              <option value="true">Activo</option>
              <option value="false">Inactivo</option>
            </select>
          </div>
        </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
