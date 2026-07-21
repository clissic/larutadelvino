import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../../services/api';
import { actividadService } from '../../services/actividad.service';
import type {
  AccionActividad,
  ActividadLogFilters,
  ActividadLogItem,
  EntidadActividad,
} from '../../types/actividad';
import {
  ACCION_ACTIVIDAD_LABELS,
  ENTIDAD_ACTIVIDAD_LABELS,
} from '../../types/actividad';

const ACCIONES: AccionActividad[] = [
  'LOGIN',
  'LOGOUT',
  'CREAR',
  'MODIFICAR',
  'ELIMINAR',
  'CONFIRMAR',
  'ANULAR',
  'CANCELAR',
  'SOLICITAR',
  'RECIBIR',
  'REGISTRAR_PAGO',
  'REGISTRAR_COBRO',
  'RESET_SISTEMA',
];

const ENTIDADES: EntidadActividad[] = [
  'SISTEMA',
  'USUARIO',
  'CLIENTE',
  'PROVEEDOR',
  'PRODUCTO',
  'COMPRA',
  'VENTA',
  'COBRANZA',
  'PAGO_PROVEEDOR',
  'NOTA_CREDITO',
  'TRANSFERENCIA',
  'MOVIMIENTO_STOCK',
  'REPARTO_GANANCIA',
];

export function ActividadLogTab() {
  const [items, setItems] = useState<ActividadLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(50);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [entidad, setEntidad] = useState<EntidadActividad | ''>('');
  const [accion, setAccion] = useState<AccionActividad | ''>('');
  const [busqueda, setBusqueda] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    const filters: ActividadLogFilters = {
      page,
      limit,
      desde: desde || undefined,
      hasta: hasta || undefined,
      entidad: entidad || undefined,
      accion: accion || undefined,
      busqueda: busqueda.trim() || undefined,
    };

    try {
      const response = await actividadService.list(filters);
      setItems(response.items);
      setTotal(response.total);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar el registro de actividad',
      );
    } finally {
      setLoading(false);
    }
  }, [page, limit, desde, hasta, entidad, accion, busqueda]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  function handleFilterSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPage(1);
    void loadData();
  }

  return (
    <>
      <form
        className="card border-0 shadow-sm mb-4"
        onSubmit={handleFilterSubmit}
      >
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-md-2">
              <label htmlFor="actividadDesde" className="form-label">
                Desde
              </label>
              <input
                id="actividadDesde"
                type="date"
                className="form-control"
                value={desde}
                onChange={(e) => setDesde(e.target.value)}
              />
            </div>
            <div className="col-md-2">
              <label htmlFor="actividadHasta" className="form-label">
                Hasta
              </label>
              <input
                id="actividadHasta"
                type="date"
                className="form-control"
                value={hasta}
                onChange={(e) => setHasta(e.target.value)}
              />
            </div>
            <div className="col-md-2">
              <label htmlFor="actividadEntidad" className="form-label">
                Entidad
              </label>
              <select
                id="actividadEntidad"
                className="form-select"
                value={entidad}
                onChange={(e) =>
                  setEntidad(e.target.value as EntidadActividad | '')
                }
              >
                <option value="">Todas</option>
                {ENTIDADES.map((value) => (
                  <option key={value} value={value}>
                    {ENTIDAD_ACTIVIDAD_LABELS[value]}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <label htmlFor="actividadAccion" className="form-label">
                Acción
              </label>
              <select
                id="actividadAccion"
                className="form-select"
                value={accion}
                onChange={(e) =>
                  setAccion(e.target.value as AccionActividad | '')
                }
              >
                <option value="">Todas</option>
                {ACCIONES.map((value) => (
                  <option key={value} value={value}>
                    {ACCION_ACTIVIDAD_LABELS[value]}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label htmlFor="actividadBusqueda" className="form-label">
                Búsqueda
              </label>
              <input
                id="actividadBusqueda"
                type="search"
                className="form-control"
                placeholder="Referencia, detalle o usuario"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>
            <div className="col-md-1">
              <button type="submit" className="btn btn-primary w-100">
                <i className="bi bi-search" />
              </button>
            </div>
          </div>
        </div>
      </form>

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
      ) : items.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body text-center text-muted py-5">
            No hay registros de actividad para los filtros seleccionados.
          </div>
        </div>
      ) : (
        <div className="card border-0 shadow-sm">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Fecha</th>
                  <th>Hora</th>
                  <th>Usuario</th>
                  <th>Acción</th>
                  <th>Entidad</th>
                  <th>Referencia</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.fecha}</td>
                    <td>{item.hora}</td>
                    <td>{item.usuarioNombre}</td>
                    <td>{ACCION_ACTIVIDAD_LABELS[item.accion]}</td>
                    <td>{ENTIDAD_ACTIVIDAD_LABELS[item.entidad]}</td>
                    <td>{item.referencia ?? '—'}</td>
                    <td className="text-muted">{item.detalle ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card-footer d-flex flex-wrap justify-content-between align-items-center gap-2">
            <small className="text-muted">
              {total} registro{total === 1 ? '' : 's'} — página {page} de{' '}
              {totalPages}
            </small>
            <nav aria-label="Paginación actividad">
              <ul className="pagination pagination-sm mb-0">
                <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
                  <button
                    type="button"
                    className="page-link"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                  >
                    Anterior
                  </button>
                </li>
                <li
                  className={`page-item ${page >= totalPages ? 'disabled' : ''}`}
                >
                  <button
                    type="button"
                    className="page-link"
                    onClick={() =>
                      setPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={page >= totalPages}
                  >
                    Siguiente
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
