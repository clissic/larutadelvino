import { useState } from 'react';
import type { PurchasesMonthKpi } from '../../types/dashboard';
import { formatCantidad, formatMoneda } from '../../types/dashboard';
import { KpiSecondaryCard } from './KpiSecondaryCard';
import { PurchasesMonthModal } from './PurchasesMonthModal';

interface KpiPurchasesMonthCardProps {
  purchases: PurchasesMonthKpi;
}

export function KpiPurchasesMonthCard({ purchases }: KpiPurchasesMonthCardProps) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <KpiSecondaryCard
        label="Compras del mes"
        ivaBase="con"
        value={formatMoneda(purchases.total)}
        icon="bi-bag-check"
        variant="info"
        subtitle={`${formatCantidad(purchases.count)} recibidas`}
        onClick={() => setModalOpen(true)}
      />

      <PurchasesMonthModal
        show={modalOpen}
        purchases={purchases}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
