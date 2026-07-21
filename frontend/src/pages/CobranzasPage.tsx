import { useCallback, useEffect, useState } from 'react';
import { ClienteDeudaCard } from '../components/cobranzas/ClienteDeudaCard';
import { CobranzaDetailModal } from '../components/cobranzas/CobranzaDetailModal';
import { CobranzaFormModal } from '../components/cobranzas/CobranzaFormModal';
import { CobranzasTable } from '../components/cobranzas/CobranzasTable';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { useAuth } from '../context/AuthContext';
import { canWriteCobranzas } from '../lib/permissions';
import { ApiError } from '../services/api';
import { cobranzasService } from '../services/cobranzas.service';
import type {
  ClienteDeuda,
  ClienteOption,
  Cobranza,
  CobranzaPayload,
} from '../types/cobranza';

interface CobranzasPageProps {
  embedded?: boolean;
}

export function CobranzasPage({ embedded = false }: CobranzasPageProps) {
  const { user } = useAuth();
  const canEdit = canWriteCobranzas(user?.rol);

  const [clientes, setClientes] = useState<ClienteOption[]>([]);
  const [clienteId, setClienteId] = useState('');
  const [deuda, setDeuda] = useState<ClienteDeuda | null>(null);
  const [cobranzas, setCobranzas] = useState<Cobranza[]>([]);
  const [loadingClientes, setLoadingClientes] = useState(true);
  const [loadingDeuda, setLoadingDeuda] = useState(false);
  const [loadingCobranzas, setLoadingCobranzas] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [detailTarget, setDetailTarget] = useState<Cobranza | null>(null);
  const [anulandoId, setAnulandoId] = useState<string | null>(null);

  const loadCobranzas = useCallback(async (filtroClienteId?: string) => {
    setLoadingCobranzas(true);
    setError(null);

    try {
      const data = await cobranzasService.list(filtroClienteId || undefined);
      setCobranzas(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudieron cargar las cobranzas',
      );
    } finally {
      setLoadingCobranzas(false);
    }
  }, []);

  const loadDeuda = useCallback(async (id: string) => {
    if (!id) {
      setDeuda(null);
      return;
    }

    setLoadingDeuda(true);
    setError(null);

    try {
      const data = await cobranzasService.getClienteDeuda(id);
      setDeuda(data);
    } catch (err) {
      setDeuda(null);
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar la deuda del cliente',
      );
    } finally {
      setLoadingDeuda(false);
    }
  }, []);

  useEffect(() => {
    async function init() {
      setLoadingClientes(true);
      setError(null);

      try {
        const data = await cobranzasService.listClientes();
        setClientes(data);
        if (data[0]) {
          setClienteId(data[0].id);
        }
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : 'No se pudieron cargar los clientes',
        );
      } finally {
        setLoadingClientes(false);
      }
    }

    void init();
    void loadCobranzas();
  }, [loadCobranzas]);

  useEffect(() => {
    if (clienteId) {
      void loadDeuda(clienteId);
      void loadCobranzas(clienteId);
    }
  }, [clienteId, loadDeuda, loadCobranzas]);

  function openForm() {
    if (!clienteId) {
      return;
    }
    setFormOpen(true);
  }

  async function handleCreate(payload: CobranzaPayload) {
    setSaving(true);
    setError(null);

    try {
      await cobranzasService.create(payload);
      setFormOpen(false);
      await Promise.all([loadDeuda(clienteId), loadCobranzas(clienteId)]);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo registrar el cobro',
      );
      throw err;
    } finally {
      setSaving(false);
    }
  }

  async function handleView(cobranza: Cobranza) {
    try {
      const detail = await cobranzasService.get(cobranza.id);
      setDetailTarget(detail);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar el detalle del cobro',
      );
    }
  }

  async function handleAnular(cobranza: Cobranza) {
    if (
      !window.confirm(
        `¿Anular el recibo ${cobranza.numeroRecibo}? Se revertirán los movimientos de cuenta corriente.`,
      )
    ) {
      return;
    }

    setAnulandoId(cobranza.id);
    setError(null);

    try {
      await cobranzasService.anular(cobranza.id);
      await Promise.all([loadDeuda(clienteId), loadCobranzas(clienteId)]);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo anular el cobro',
      );
    } finally {
      setAnulandoId(null);
    }
  }

  return (
    <>
      {!embedded ? (
        <PageHeader
          title="Cobranzas"
          description="Pagos recibidos de clientes"
        >
          {canEdit ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={openForm}
              disabled={!clienteId || loadingDeuda}
            >
              <i className="bi bi-plus-lg me-2" />
              Registrar cobro
            </button>
          ) : null}
        </PageHeader>
      ) : (
        <div className="d-flex justify-content-end mb-3">
          {canEdit ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={openForm}
              disabled={!clienteId || loadingDeuda}
            >
              <i className="bi bi-plus-lg me-2" />
              Registrar cobro
            </button>
          ) : null}
        </div>
      )}

      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <label htmlFor="cliente-filtro" className="form-label">
            Cliente
          </label>
          <select
            id="cliente-filtro"
            className="form-select"
            value={clienteId}
            onChange={(e) => setClienteId(e.target.value)}
            disabled={loadingClientes}
          >
            {clientes.length === 0 ? (
              <option value="">Sin clientes</option>
            ) : (
              clientes.map((cliente) => (
                <option key={cliente.id} value={cliente.id}>
                  {cliente.codigo} — {cliente.razonSocial}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      <ClienteDeudaCard deuda={deuda} loading={loadingDeuda} />

      <h5 className="mb-3">Historial de pagos</h5>

      {loadingCobranzas ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      ) : (
        <CobranzasTable
          cobranzas={cobranzas}
          canEdit={canEdit}
          onView={(c) => void handleView(c)}
          onAnular={(c) => void handleAnular(c)}
          anulandoId={anulandoId}
        />
      )}

      <CobranzaFormModal
        show={formOpen}
        clienteId={clienteId}
        deuda={deuda}
        saving={saving}
        onClose={() => setFormOpen(false)}
        onSubmit={handleCreate}
      />

      <CobranzaDetailModal
        show={Boolean(detailTarget)}
        cobranza={detailTarget}
        onClose={() => setDetailTarget(null)}
      />
    </>
  );
}
