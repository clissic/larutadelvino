import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { NotaCreditoEnvasesForm } from '../components/notas-credito/NotaCreditoEnvasesForm';
import { PageHeader } from '../components/ui/PagePlaceholder';
import { notasCreditoProveedorService } from '../services/notas-credito-proveedor.service';

export function NotaCreditoEnvasesFormPage() {
  const { id } = useParams();
  const isNew = !id;
  const [numero, setNumero] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      return;
    }

    void notasCreditoProveedorService.get(id).then((nota) => {
      setNumero(nota.numero);
    });
  }, [id]);

  return (
    <>
      <PageHeader
        title={
          isNew
            ? 'Nueva nota de crédito (envases)'
            : `Nota de crédito ${numero ?? ''}`
        }
        description="Devolución de envases al proveedor"
      >
        <Link to="/notas-credito" className="btn btn-outline-secondary">
          Volver al listado
        </Link>
      </PageHeader>

      <NotaCreditoEnvasesForm notaId={id} />
    </>
  );
}
