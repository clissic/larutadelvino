import { useState } from 'react';
import type { StockValueKpi } from '../../types/dashboard';
import { formatMoneda } from '../../types/dashboard';
import { KpiSecondaryCard } from './KpiSecondaryCard';
import { StockValueModal } from './StockValueModal';

interface KpiStockValueCardProps {
  stockValue: StockValueKpi;
}

export function KpiStockValueCard({ stockValue }: KpiStockValueCardProps) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <KpiSecondaryCard
        label="Valor stock"
        ivaBase="sin"
        value={formatMoneda(stockValue.total)}
        icon="bi-boxes"
        onClick={() => setModalOpen(true)}
      />

      <StockValueModal
        show={modalOpen}
        stockValue={stockValue}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
