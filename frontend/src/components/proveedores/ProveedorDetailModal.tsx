import type { ReactNode } from 'react';
import type { Proveedor } from '../../services/proveedores.service';
import { formatMoneda } from '../../types/compra';
import { labelTipoProveedor } from '../../types/proveedor';

interface ProveedorDetailModalProps {
  show: boolean;
  proveedor: Proveedor | null;
  canEdit?: boolean;
  onClose: () => void;
  onEdit?: (proveedor: Proveedor) => void;
}

function formatFecha(value: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function DetailField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="col-md-6">
      <div className="text-muted small">{label}</div>
      <div>{children}</div>
    </div>
  );
}

export function ProveedorDetailModal({
  show,
  proveedor,
  canEdit = false,
  onClose,
  onEdit,
}: ProveedorDetailModalProps) {
  if (!show || !proveedor) {
    return null;
  }

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog">
        <div className="modal-dialog modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">
                {proveedor.codigo} — {proveedor.razonSocial}
              </h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Cerrar"
              />
            </div>

            <div className="modal-body">
              <div className="row g-3">
                <DetailField label="Código">{proveedor.codigo}</DetailField>
                <DetailField label="Razón social">
                  {proveedor.razonSocial}
                </DetailField>
                <DetailField label="RUT">{proveedor.rut ?? '—'}</DetailField>
                <DetailField label="Tipo">
                  {labelTipoProveedor(proveedor.tipo)}
                </DetailField>
                <DetailField label="Teléfono">
                  {proveedor.telefono ?? '—'}
                </DetailField>
                <DetailField label="Email">
                  {proveedor.email ?? '—'}
                </DetailField>
                <DetailField label="Dirección">
                  {proveedor.direccion ?? '—'}
                </DetailField>
                <DetailField label="Crédito disponible (s/IVA)">
                  <span className="fw-semibold">
                    {formatMoneda(proveedor.credito)}
                  </span>
                </DetailField>
                <DetailField label="Estado">
                  <span
                    className={`badge ${proveedor.activo ? 'text-bg-success' : 'text-bg-secondary'}`}
                  >
                    {proveedor.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </DetailField>
                <DetailField label="Creado">
                  {formatFecha(proveedor.createdAt)}
                </DetailField>
                <DetailField label="Última actualización">
                  {formatFecha(proveedor.updatedAt)}
                </DetailField>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={onClose}
              >
                Cerrar
              </button>
              {canEdit && onEdit ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onEdit(proveedor)}
                >
                  Editar
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  );
}
