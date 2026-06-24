import { useState } from 'react';
import type { MonthlyOrdersKpi } from '../../types/dashboard';
import { formatCantidad } from '../../types/dashboard';
import { KpiSecondaryCard } from './KpiSecondaryCard';
import { MonthlyOrdersModal } from './MonthlyOrdersModal';

interface KpiMonthlyOrdersCardProps {
  monthlyOrders: MonthlyOrdersKpi;
}

export function KpiMonthlyOrdersCard({
  monthlyOrders,
}: KpiMonthlyOrdersCardProps) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <KpiSecondaryCard
        label="Pedidos del mes"
        value={formatCantidad(monthlyOrders.count)}
        icon="bi-cart-check"
        variant="info"
        onClick={() => setModalOpen(true)}
      />

      <MonthlyOrdersModal
        show={modalOpen}
        monthlyOrders={monthlyOrders}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
