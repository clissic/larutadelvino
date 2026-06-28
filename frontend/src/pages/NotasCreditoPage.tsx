import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MovimientosCreditoTable } from '../components/notas-credito/MovimientosCreditoTable';
import { NotasCreditoTable } from '../components/notas-credito/NotasCreditoTable';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { useAuth } from '../context/AuthContext';
import { canWriteCatalogo } from '../lib/permissions';
import { ApiError } from '../services/api';
import { notasCreditoProveedorService } from '../services/notas-credito-proveedor.service';
import type {
  MovimientoCreditoProveedor,
  NotaCreditoProveedor,
  ProveedorOption,
} from '../types/nota-credito-proveedor';
import { formatMoneda } from '../types/nota-credito-proveedor';

type TabListado = 'notas' | 'movimientos';

export function NotasCreditoPage() {
  const { user } = useAuth();
  const canEdit = canWriteCatalogo(user?.rol);
  const [activeTab, setActiveTab] = useState<TabListado>('notas');
  const [notas, setNotas] = useState<NotaCreditoProveedor[]>([]);
  const [movimientos, setMovimientos] = useState<MovimientoCreditoProveedor[]>(
    [],
  );
  const [proveedores, setProveedores] = useState<ProveedorOption[]>([]);
  const [proveedorId, setProveedorId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const proveedorSeleccionado = proveedores.find((p) => p.id === proveedorId);

  const loadData = useCallback(async () => {
    if (!proveedorId) {
      setNotas([]);
      setMovimientos([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [notasData, movimientosData] = await Promise.all([
        notasCreditoProveedorService.list({ proveedorId }),
        notasCreditoProveedorService.listMovimientos(proveedorId),
      ]);
      setNotas(notasData);
      setMovimientos(movimientosData);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudieron cargar las notas de crédito',
      );
    } finally {
      setLoading(false);
    }
  }, [proveedorId]);

  useEffect(() => {
    async function loadProveedores() {
      try {
        const data = await notasCreditoProveedorService.listProveedores();
        setProveedores(data);
        if (data.length > 0) {
          setProveedorId((current) => current || data[0].id);
        }
      } catch {
        setProveedores([]);
      }
    }

    void loadProveedores();
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <>
      <PageHeader
        title="Notas de crédito"
        description="Notas de crédito generadas por proveedores"
      />

      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div className="flex-grow-1" style={{ maxWidth: 420 }}>
          <label htmlFor="filtroProveedor" className="form-label">
            Proveedor
          </label>
          <select
            id="filtroProveedor"
            className="form-select"
            value={proveedorId}
            onChange={(e) => setProveedorId(e.target.value)}
            disabled={proveedores.length === 0}
          >
            {proveedores.length === 0 ? (
              <option value="">Sin proveedores</option>
            ) : (
              proveedores.map((proveedor) => (
                <option key={proveedor.id} value={proveedor.id}>
                  {proveedor.codigo} — {proveedor.razonSocial}
                </option>
              ))
            )}
          </select>
          {proveedorSeleccionado ? (
            <small className="text-muted">
              Crédito disponible (s/IVA):{' '}
              <span className="fw-medium">
                {formatMoneda(proveedorSeleccionado.credito ?? 0)}
              </span>
            </small>
          ) : null}
        </div>

        {canEdit && proveedorId ? (
          <Link
            to={`/notas-credito/nueva?proveedorId=${proveedorId}`}
            className="btn btn-primary"
          >
            <i className="bi bi-plus-lg me-2" />
            Nueva nota de crédito
          </Link>
        ) : null}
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
            className={`nav-link ${activeTab === 'notas' ? 'active' : ''}`}
            onClick={() => setActiveTab('notas')}
          >
            Notas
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
      ) : activeTab === 'notas' ? (
        <NotasCreditoTable notas={notas} canEdit={canEdit} />
      ) : (
        <MovimientosCreditoTable movimientos={movimientos} />
      )}
    </>
  );
}
