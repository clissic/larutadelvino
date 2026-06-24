import { useState } from 'react';
import type { OverdueCustomersKpi } from '../../types/dashboard';
import { formatCantidad } from '../../types/dashboard';
import { KpiSecondaryCard } from './KpiSecondaryCard';
import { OverdueCustomersModal } from './OverdueCustomersModal';

interface KpiOverdueCustomersCardProps {
  overdueCustomers: OverdueCustomersKpi;
}

export function KpiOverdueCustomersCard({
  overdueCustomers,
}: KpiOverdueCustomersCardProps) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <KpiSecondaryCard
        label="Clientes morosos"
        value={formatCantidad(overdueCustomers.count)}
        icon="bi-person-x"
        variant="danger"
        onClick={() => setModalOpen(true)}
      />

      <OverdueCustomersModal
        show={modalOpen}
        overdueCustomers={overdueCustomers}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
