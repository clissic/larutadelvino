import { type FormEvent, useEffect, useState } from 'react';
import type {
  MedioPagoProveedor,
  RegistrarPagoProveedorPayload,
} from '../../services/proveedores.service';
import { MEDIO_PAGO_OPTIONS, formatMoneda } from '../../types/compra';

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

interface RegistrarPagoProveedorModalProps {
  show: boolean;
  proveedorNombre: string;
  montoSugerido?: number;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (payload: RegistrarPagoProveedorPayload) => Promise<void>;
}

export function RegistrarPagoProveedorModal({
  show,
  proveedorNombre,
  montoSugerido = 0,
  saving = false,
  onClose,
  onSubmit,
}: RegistrarPagoProveedorModalProps) {
  const [fecha, setFecha] = useState(todayIsoDate());
  const [fechaCobroCheque, setFechaCobroCheque] = useState(todayIsoDate());
  const [monto, setMonto] = useState('');
  const [medioPago, setMedioPago] = useState<MedioPagoProveedor>('TRANSFERENCIA');
  const [observaciones, setObservaciones] = useState('');

  useEffect(() => {
    if (show) {
      const hoy = todayIsoDate();
      setFecha(hoy);
      setFechaCobroCheque(hoy);
      setMonto(montoSugerido > 0 ? String(montoSugerido) : '');
      setMedioPago('TRANSFERENCIA');
      setObservaciones('');
    }
  }, [show, montoSugerido]);

  if (!show) {
    return null;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const montoNumero = Number(monto);
    if (!montoNumero || montoNumero <= 0) {
      return;
    }

    if (medioPago === 'CHEQUE' && !fechaCobroCheque) {
      return;
    }

    await onSubmit({
      monto: montoNumero,
      medioPago,
      fecha,
      fechaCobroCheque: medioPago === 'CHEQUE' ? fechaCobroCheque : undefined,
      observaciones: observaciones.trim() || undefined,
    });
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog">
          <form className="modal-content" onSubmit={(e) => void handleSubmit(e)}>
            <div className="modal-header">
              <h5 className="modal-title">Registrar pago — {proveedorNombre}</h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                disabled={saving}
                aria-label="Cerrar"
              />
            </div>

            <div className="modal-body">
              <div className="mb-3">
                <label htmlFor="pago-monto" className="form-label">
                  Monto
                </label>
                <div className="input-group">
                  <span className="input-group-text">$</span>
                  <input
                    id="pago-monto"
                    type="number"
                    min="0.01"
                    step="0.01"
                    className="form-control"
                    value={monto}
                    onChange={(event) => setMonto(event.target.value)}
                    required
                    disabled={saving}
                  />
                </div>
                {montoSugerido > 0 ? (
                  <div className="form-text">
                    Deuda actual: {formatMoneda(montoSugerido)}
                  </div>
                ) : null}
              </div>

              <div className="mb-3">
                <label htmlFor="pago-fecha" className="form-label">
                  Fecha del pago
                </label>
                <input
                  id="pago-fecha"
                  type="date"
                  className="form-control"
                  value={fecha}
                  onChange={(event) => setFecha(event.target.value)}
                  required
                  disabled={saving}
                />
              </div>

              <div className="mb-3">
                <label htmlFor="pago-medio" className="form-label">
                  Modalidad de pago
                </label>
                <select
                  id="pago-medio"
                  className="form-select"
                  value={medioPago}
                  onChange={(event) =>
                    setMedioPago(event.target.value as MedioPagoProveedor)
                  }
                  disabled={saving}
                  required
                >
                  {MEDIO_PAGO_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {medioPago === 'CHEQUE' ? (
                <div className="mb-3">
                  <label htmlFor="pago-fecha-cobro-cheque" className="form-label">
                    Fecha de cobro del cheque
                  </label>
                  <input
                    id="pago-fecha-cobro-cheque"
                    type="date"
                    className="form-control"
                    value={fechaCobroCheque}
                    onChange={(event) => setFechaCobroCheque(event.target.value)}
                    required
                    disabled={saving}
                  />
                  <div className="form-text">
                    Fecha en la que se debitará el cheque para los indicadores de
                    caja.
                  </div>
                </div>
              ) : null}

              <div className="mb-0">
                <label htmlFor="pago-observaciones" className="form-label">
                  Observaciones
                </label>
                <textarea
                  id="pago-observaciones"
                  className="form-control"
                  rows={2}
                  value={observaciones}
                  onChange={(event) => setObservaciones(event.target.value)}
                  disabled={saving}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={onClose}
                disabled={saving}
              >
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Registrando...' : 'Registrar pago'}
              </button>
            </div>
          </form>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  );
}
