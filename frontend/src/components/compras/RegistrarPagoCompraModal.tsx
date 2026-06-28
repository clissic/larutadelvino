import { useState } from 'react';
import type { Compra, MedioPago } from '../../types/compra';
import { formatMoneda, MEDIO_PAGO_OPTIONS } from '../../types/compra';

interface RegistrarPagoCompraModalProps {
  show: boolean;
  compra: Compra;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    medioPago: MedioPago;
    fecha: string;
    observaciones?: string;
  }) => void;
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function RegistrarPagoCompraModal({
  show,
  compra,
  submitting,
  onClose,
  onConfirm,
}: RegistrarPagoCompraModalProps) {
  const [medioPago, setMedioPago] = useState<MedioPago>('TRANSFERENCIA');
  const [fecha, setFecha] = useState(todayIsoDate());
  const [observaciones, setObservaciones] = useState('');

  if (!show) {
    return null;
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Registrar pago — {compra.numero}</h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                disabled={submitting}
                aria-label="Cerrar"
              />
            </div>

            <div className="modal-body">
              <p className="mb-3">
                Total a pagar:{' '}
                <strong>{formatMoneda(compra.total)}</strong>
              </p>

              <div className="mb-3">
                <label htmlFor="medio-pago-compra" className="form-label">
                  Método de pago
                </label>
                <select
                  id="medio-pago-compra"
                  className="form-select"
                  value={medioPago}
                  onChange={(event) =>
                    setMedioPago(event.target.value as MedioPago)
                  }
                  disabled={submitting}
                >
                  {MEDIO_PAGO_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-3">
                <label htmlFor="fecha-pago-compra" className="form-label">
                  Fecha de pago
                </label>
                <input
                  id="fecha-pago-compra"
                  type="date"
                  className="form-control"
                  value={fecha}
                  onChange={(event) => setFecha(event.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="mb-0">
                <label htmlFor="obs-pago-compra" className="form-label">
                  Observaciones
                </label>
                <input
                  id="obs-pago-compra"
                  type="text"
                  className="form-control"
                  value={observaciones}
                  onChange={(event) => setObservaciones(event.target.value)}
                  disabled={submitting}
                  placeholder="Opcional"
                />
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={submitting}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  onConfirm({
                    medioPago,
                    fecha,
                    observaciones: observaciones.trim() || undefined,
                  })
                }
                disabled={submitting}
              >
                {submitting ? 'Registrando...' : 'Confirmar pago'}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  );
}
