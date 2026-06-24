import { useState } from 'react';
import type { LowStockKpi } from '../../types/dashboard';
import { formatCantidad } from '../../types/dashboard';
import { KpiSecondaryCard } from './KpiSecondaryCard';
import { LowStockModal } from './LowStockModal';

interface KpiLowStockCardProps {
  lowStock: LowStockKpi;
}

export function KpiLowStockCard({ lowStock }: KpiLowStockCardProps) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <KpiSecondaryCard
        label="Productos con bajo stock"
        value={formatCantidad(lowStock.count)}
        icon="bi-exclamation-triangle"
        variant="danger"
        onClick={() => setModalOpen(true)}
      />

      <LowStockModal
        show={modalOpen}
        lowStock={lowStock}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
