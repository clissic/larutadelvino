import type { Proveedor } from '../../services/proveedores.service';
import { labelTipoProveedor } from '../../types/proveedor';

interface ProveedoresTableProps {
  proveedores: Proveedor[];
  canEdit: boolean;
  onEdit: (proveedor: Proveedor) => void;
  onDelete: (proveedor: Proveedor) => void;
}

export function ProveedoresTable({
  proveedores,
  canEdit,
  onEdit,
  onDelete,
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
              <th>Dirección</th>
              <th>Teléfono</th>
              <th>Email</th>
              {canEdit ? <th className="text-end">Acciones</th> : null}
            </tr>
          </thead>
          <tbody>
            {proveedores.map((proveedor) => (
              <tr key={proveedor.id}>
                <td className="fw-medium">{proveedor.codigo}</td>
                <td>{proveedor.razonSocial}</td>
                <td>{proveedor.rut ?? '—'}</td>
                <td>{labelTipoProveedor(proveedor.tipo)}</td>
                <td>{proveedor.direccion ?? '—'}</td>
                <td>{proveedor.telefono ?? '—'}</td>
                <td>{proveedor.email ?? '—'}</td>
                {canEdit ? (
                  <td className="text-end">
                    <div className="btn-group btn-group-sm">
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
