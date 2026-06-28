import { useState } from 'react';
import type { DashboardData } from '../../types/dashboard';
import { formatMoneda, formatPorcentaje } from '../../types/dashboard';
import { GrossMarginInfoModal } from './GrossMarginInfoModal';
import { KpiPrimaryCard } from './KpiPrimaryCard';

interface KpiGrossMarginCardProps {
  data: Pick<
    DashboardData,
    | 'grossMarginPercent'
    | 'merchandiseNetSales'
    | 'profitCurrentMonth'
    | 'costOfGoodsSold'
    | 'periodComparison'
  >;
}

export function KpiGrossMarginCard({ data }: KpiGrossMarginCardProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const displayValue =
    data.merchandiseNetSales > 0
      ? formatPorcentaje(data.grossMarginPercent)
      : '—';

  return (
    <>
      <KpiPrimaryCard
        columnClass="col-12 col-lg-6"
        label="Margen bruto del mes"
        value={displayValue}
        icon="bi-pie-chart"
        accent="success"
        subtitle={`Sobre ventas netas (s/IVA) ${formatMoneda(data.merchandiseNetSales)}`}
        onClick={() => setModalOpen(true)}
      />

      <GrossMarginInfoModal
        show={modalOpen}
        merchandiseNetSales={data.merchandiseNetSales}
        grossProfit={data.profitCurrentMonth}
        costOfGoodsSold={data.costOfGoodsSold}
        grossMarginPercent={data.grossMarginPercent}
        periodComparison={data.periodComparison}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
