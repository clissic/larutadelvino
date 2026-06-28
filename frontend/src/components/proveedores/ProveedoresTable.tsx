import type { Proveedor } from '../../services/proveedores.service';
import { labelTipoProveedor } from '../../types/proveedor';
import { formatMoneda } from '../../types/compra';

interface ProveedoresTableProps {
  proveedores: Proveedor[];
  canEdit: boolean;
  onSelect: (proveedor: Proveedor) => void;
  onEdit: (proveedor: Proveedor) => void;
  onDelete: (proveedor: Proveedor) => void;
  onViewDeuda: (proveedor: Proveedor) => void;
}

export function ProveedoresTable({
  proveedores,
  canEdit,
  onSelect,
  onEdit,
  onDelete,
  onViewDeuda,
}: ProveedoresTableProps) {
  if (proveedores.length === 0) {
    return (
      <div className="card border-0 shadow-sm app-data-table-card">
        <div className="card-body text-center text-muted py-5">
          <i className="bi bi-building fs-1 d-block mb-2" />
          No hay proveedores cargados.
        </div>
      </div>
    );
  }

  return (
    <div className="card border-0 shadow-sm app-data-table-card">
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Código</th>
              <th>Razón social</th>
              <th>RUT</th>
              <th>Tipo</th>
              <th>Teléfono</th>
              <th>Email</th>
              <th className="text-end">Crédito (s/IVA)</th>
              <th className="text-end">Adeudado</th>
              {canEdit ? <th className="text-end">Acciones</th> : null}
            </tr>
          </thead>
          <tbody>
            {proveedores.map((proveedor) => (
              <tr
                key={proveedor.id}
                role="button"
                tabIndex={0}
                style={{ cursor: 'pointer' }}
                onClick={() => onSelect(proveedor)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelect(proveedor);
                  }
                }}
              >
                <td className="fw-medium">{proveedor.codigo}</td>
                <td>{proveedor.razonSocial}</td>
                <td>{proveedor.rut ?? '—'}</td>
                <td>{labelTipoProveedor(proveedor.tipo)}</td>
                <td>{proveedor.telefono ?? '—'}</td>
                <td>{proveedor.email ?? '—'}</td>
                <td className="text-end">{formatMoneda(proveedor.credito)}</td>
                <td className="text-end">
                  <div
                    className="d-inline-flex align-items-center justify-content-end gap-1"
                    onClick={(event) => event.stopPropagation()}
                    onKeyDown={(event) => event.stopPropagation()}
                  >
                    <span
                      className={
                        proveedor.montoAdeudado > 0
                          ? 'fw-medium text-danger'
                          : 'text-muted'
                      }
                    >
                      {formatMoneda(proveedor.montoAdeudado ?? 0)}
                    </span>
                    {proveedor.montoAdeudado > 0 ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-link text-secondary p-0"
                        title="Ver pedidos con pago pendiente"
                        aria-label={`Ver pedidos con pago pendiente de ${proveedor.razonSocial}`}
                        onClick={() => onViewDeuda(proveedor)}
                      >
                        <i className="bi bi-list-ul fs-6" />
                      </button>
                    ) : null}
                  </div>
                </td>
                {canEdit ? (
                  <td className="text-end">
                    <div
                      className="btn-group btn-group-sm"
                      onClick={(event) => event.stopPropagation()}
                      onKeyDown={(event) => event.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={() => onEdit(proveedor)}
                        title="Editar"
                      >
                        <i className="bi bi-pencil" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={() => onDelete(proveedor)}
                        title="Eliminar"
                      >
                        <i className="bi bi-trash" />
                      </button>
                    </div>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
