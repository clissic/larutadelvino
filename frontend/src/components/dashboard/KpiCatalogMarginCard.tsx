import { useState } from 'react';
import type { CatalogMarginKpi } from '../../types/dashboard';
import { formatCantidad, formatPorcentaje } from '../../types/dashboard';
import { CatalogMarginModal } from './CatalogMarginModal';
import { KpiPrimaryCard } from './KpiPrimaryCard';

interface KpiCatalogMarginCardProps {
  catalogMargin: CatalogMarginKpi;
}

export function KpiCatalogMarginCard({
  catalogMargin,
}: KpiCatalogMarginCardProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const displayValue =
    catalogMargin.averageMarginPercent !== null
      ? formatPorcentaje(catalogMargin.averageMarginPercent)
      : '—';

  return (
    <>
      <KpiPrimaryCard
        columnClass="col-12 col-lg-6"
        label="Relación compra–venta"
        value={displayValue}
        icon="bi-percent"
        accent="info"
        subtitle={`Promedio de ${formatCantidad(catalogMargin.eligibleCount)} productos · precios c/IVA`}
        onClick={() => setModalOpen(true)}
      />

      <CatalogMarginModal
        show={modalOpen}
        catalogMargin={catalogMargin}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
