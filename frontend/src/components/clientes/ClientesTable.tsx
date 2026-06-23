import type { Cliente } from '../../services/clientes.service';
import { formatMoneda } from '../../types/cliente';

interface ClientesTableProps {
  clientes: Cliente[];
  canEdit: boolean;
  onEdit: (cliente: Cliente) => void;
  onDelete: (cliente: Cliente) => void;
}

export function ClientesTable({
  clientes,
  canEdit,
  onEdit,
  onDelete,
}: ClientesTableProps) {
  if (clientes.length === 0) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center text-muted py-5">
          <i className="bi bi-people fs-1 d-block mb-2" />
          No hay clientes cargados.
        </div>
      </div>
    );
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-light">
            <tr>
              <th>Código</th>
              <th>Razón social</th>
              <th>Nombre comercial</th>
              <th>RUT</th>
              <th>Teléfono</th>
              <th>Email</th>
              <th className="text-end">Límite crédito</th>
              <th className="text-end">Saldo CC</th>
              {canEdit ? <th className="text-end">Acciones</th> : null}
            </tr>
          </thead>
          <tbody>
            {clientes.map((cliente) => (
              <tr key={cliente.id}>
                <td className="fw-medium">{cliente.codigo}</td>
                <td>{cliente.razonSocial}</td>
                <td>{cliente.nombreComercial ?? '—'}</td>
                <td>{cliente.rut ?? '—'}</td>
                <td>{cliente.telefono ?? '—'}</td>
                <td>{cliente.email ?? '—'}</td>
                <td className="text-end">
                  {formatMoneda(cliente.limiteCredito)}
                </td>
                <td className="text-end">
                  {formatMoneda(cliente.saldoCuentaCorriente)}
                </td>
                {canEdit ? (
                  <td className="text-end">
                    <div className="btn-group btn-group-sm">
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={() => onEdit(cliente)}
                        title="Editar"
                      >
                        <i className="bi bi-pencil" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={() => onDelete(cliente)}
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
