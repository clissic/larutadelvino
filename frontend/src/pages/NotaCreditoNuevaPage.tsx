import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { NotaCreditoEnvasesForm } from '../components/notas-credito/NotaCreditoEnvasesForm';
import { PageHeader } from '../components/ui/PagePlaceholder';

type TabNuevaNota = 'envases' | 'metas' | 'mailing';

export function NotaCreditoNuevaPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const proveedorId = searchParams.get('proveedorId') ?? '';
  const [activeTab, setActiveTab] = useState<TabNuevaNota>('envases');

  if (!proveedorId) {
    return <Navigate to="/notas-credito" replace />;
  }

  return (
    <>
      <PageHeader
        title="Nueva nota de crédito"
        description="Registrá una nota de crédito del proveedor"
      >
        <Link to="/notas-credito" className="btn btn-outline-secondary">
          Volver al listado
        </Link>
      </PageHeader>

      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'envases' ? 'active' : ''}`}
            onClick={() => setActiveTab('envases')}
          >
            Envases
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'metas' ? 'active' : ''}`}
            onClick={() => setActiveTab('metas')}
          >
            Metas
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'mailing' ? 'active' : ''}`}
            onClick={() => setActiveTab('mailing')}
          >
            Mailing
          </button>
        </li>
      </ul>

      {activeTab === 'envases' ? (
        <NotaCreditoEnvasesForm
          initialProveedorId={proveedorId}
          lockProveedor
          embedded
          onCancel={() => navigate('/notas-credito')}
        />
      ) : (
        <div className="card border-0 shadow-sm">
          <div className="card-body text-center text-muted py-5">
            <i className="bi bi-hourglass-split fs-1 d-block mb-2" />
            <p className="mb-0">
              Las notas de crédito por{' '}
              {activeTab === 'metas' ? 'metas' : 'mailing'} estarán disponibles
              próximamente.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
