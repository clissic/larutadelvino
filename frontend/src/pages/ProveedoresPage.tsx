import { useCallback, useEffect, useState } from 'react';
import { ProveedorDeudaModal } from '../components/proveedores/ProveedorDeudaModal';
import { RegistrarPagoProveedorModal } from '../components/proveedores/RegistrarPagoProveedorModal';
import { ProveedorDetailModal } from '../components/proveedores/ProveedorDetailModal';
import { ProveedorFormModal } from '../components/proveedores/ProveedorFormModal';
import { ProveedoresTable } from '../components/proveedores/ProveedoresTable';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { useAuth } from '../context/AuthContext';
import { canWriteCatalogo } from '../lib/permissions';
import { ApiError } from '../services/api';
import {
  proveedoresService,
  type MesDisponibleCuentaCorriente,
  type Proveedor,
  type ProveedorCuentaCorriente,
  type ProveedorPayload,
  type RegistrarPagoProveedorPayload,
} from '../services/proveedores.service';

function currentMonthYear(): { mes: number; anio: number } {
  const now = new Date();
  return { mes: now.getMonth() + 1, anio: now.getFullYear() };
}

export function ProveedoresPage() {
  const { user } = useAuth();
  const canEdit = canWriteCatalogo(user?.rol);

  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Proveedor | null>(null);
  const [detailTarget, setDetailTarget] = useState<Proveedor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Proveedor | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deudaOpen, setDeudaOpen] = useState(false);
  const [deudaProveedorId, setDeudaProveedorId] = useState<string | null>(null);
  const [deudaData, setDeudaData] = useState<ProveedorCuentaCorriente | null>(
    null,
  );
  const [deudaMeses, setDeudaMeses] = useState<MesDisponibleCuentaCorriente[]>(
    [],
  );
  const [deudaMesSeleccionado, setDeudaMesSeleccionado] = useState<{
    mes: number;
    anio: number;
  } | null>(null);
  const [deudaLoading, setDeudaLoading] = useState(false);
  const [deudaError, setDeudaError] = useState<string | null>(null);
  const [pagoModalOpen, setPagoModalOpen] = useState(false);
  const [registrandoPago, setRegistrandoPago] = useState(false);

  const loadProveedores = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await proveedoresService.list();
      setProveedores(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudieron cargar los proveedores',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCuentaCorriente = useCallback(
    async (proveedorId: string, mes: number, anio: number) => {
      setDeudaLoading(true);
      setDeudaError(null);

      try {
        const data = await proveedoresService.getCuentaCorriente(
          proveedorId,
          mes,
          anio,
        );
        setDeudaData(data);
        setDeudaMesSeleccionado({ mes, anio });
      } catch (err) {
        setDeudaError(
          err instanceof ApiError
            ? err.message
            : 'No se pudo cargar la cuenta corriente',
        );
      } finally {
        setDeudaLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    void loadProveedores();
  }, [loadProveedores]);

  function openCreate() {
    setSelected(null);
    setModalOpen(true);
  }

  function openDetail(proveedor: Proveedor) {
    setDetailTarget(proveedor);
    setDetailOpen(true);
  }

  function openEdit(proveedor: Proveedor) {
    setDetailOpen(false);
    setDetailTarget(null);
    setSelected(proveedor);
    setModalOpen(true);
  }

  async function handleSubmit(payload: ProveedorPayload) {
    setSaving(true);
    setError(null);

    try {
      if (selected) {
        await proveedoresService.update(selected.id, payload);
      } else {
        await proveedoresService.create(payload);
      }

      setModalOpen(false);
      setSelected(null);
      await loadProveedores();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo guardar el proveedor',
      );
    } finally {
      setSaving(false);
    }
  }

  async function openDeuda(proveedor: Proveedor) {
    const { mes, anio } = currentMonthYear();

    setDeudaOpen(true);
    setDeudaProveedorId(proveedor.id);
    setDeudaData(null);
    setDeudaError(null);
    setDeudaMeses([]);
    setDeudaMesSeleccionado({ mes, anio });
    setDeudaLoading(true);

    try {
      const meses = await proveedoresService.getMesesCuentaCorriente(
        proveedor.id,
      );
      setDeudaMeses(meses);

      const periodo =
        meses.find((item) => item.mes === mes && item.anio === anio) ??
        meses[0] ??
        { mes, anio };

      await loadCuentaCorriente(proveedor.id, periodo.mes, periodo.anio);
    } catch (err) {
      setDeudaError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar la cuenta corriente',
      );
      setDeudaLoading(false);
    }
  }

  function closeDeuda() {
    setDeudaOpen(false);
    setDeudaProveedorId(null);
    setDeudaData(null);
    setDeudaError(null);
    setDeudaMeses([]);
    setDeudaMesSeleccionado(null);
    setPagoModalOpen(false);
  }

  function handleMesChange(mes: number, anio: number) {
    if (!deudaProveedorId) {
      return;
    }

    void loadCuentaCorriente(deudaProveedorId, mes, anio);
  }

  async function handleRegistrarPago(payload: RegistrarPagoProveedorPayload) {
    if (!deudaProveedorId || !deudaMesSeleccionado) {
      return;
    }

    setRegistrandoPago(true);
    setDeudaError(null);

    try {
      await proveedoresService.registrarPago(deudaProveedorId, payload);
      setPagoModalOpen(false);

      const meses = await proveedoresService.getMesesCuentaCorriente(
        deudaProveedorId,
      );
      setDeudaMeses(meses);

      await Promise.all([
        loadCuentaCorriente(
          deudaProveedorId,
          deudaMesSeleccionado.mes,
          deudaMesSeleccionado.anio,
        ),
        loadProveedores(),
      ]);
    } catch (err) {
      setDeudaError(
        err instanceof ApiError ? err.message : 'No se pudo registrar el pago',
      );
    } finally {
      setRegistrandoPago(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);
    setError(null);

    try {
      await proveedoresService.remove(deleteTarget.id);
      setDeleteTarget(null);
      await loadProveedores();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo eliminar el proveedor',
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader title="Proveedores" description="Gestión de proveedores">
        {canEdit ? (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <i className="bi bi-plus-lg me-2" />
            Nuevo proveedor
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
        <ProveedoresTable
          proveedores={proveedores}
          canEdit={canEdit}
          onSelect={openDetail}
          onEdit={openEdit}
          onDelete={setDeleteTarget}
          onViewDeuda={openDeuda}
        />
      )}

      <ProveedorDeudaModal
        show={deudaOpen}
        loading={deudaLoading}
        error={deudaError}
        data={deudaData}
        meses={deudaMeses}
        mesSeleccionado={deudaMesSeleccionado}
        canEdit={canEdit}
        registrandoPago={registrandoPago}
        onClose={closeDeuda}
        onMesChange={handleMesChange}
        onRegistrarPago={() => setPagoModalOpen(true)}
      />

      <RegistrarPagoProveedorModal
        show={pagoModalOpen}
        proveedorNombre={deudaData?.proveedorNombre ?? ''}
        montoSugerido={deudaData?.montoAdeudado ?? 0}
        saving={registrandoPago}
        onClose={() => setPagoModalOpen(false)}
        onSubmit={handleRegistrarPago}
      />

      <ProveedorDetailModal
        show={detailOpen}
        proveedor={detailTarget}
        canEdit={canEdit}
        onClose={() => {
          setDetailOpen(false);
          setDetailTarget(null);
        }}
        onEdit={openEdit}
      />

      <ProveedorFormModal
        show={modalOpen}
        proveedor={selected}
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
                  <h2 className="modal-title h5">Eliminar proveedor</h2>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setDeleteTarget(null)}
                    disabled={deleting}
                  />
                </div>
                <div className="modal-body">
                  ¿Confirmás la eliminación de{' '}
                  <strong>{deleteTarget.razonSocial}</strong>? Esta acción es un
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
