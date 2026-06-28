import { useState } from 'react';
import type { SupplierCreditKpi } from '../../types/dashboard';
import { formatMoneda } from '../../types/dashboard';
import { KpiSecondaryCard } from './KpiSecondaryCard';
import { SupplierCreditModal } from './SupplierCreditModal';

interface KpiSupplierCreditCardProps {
  supplierCredit: SupplierCreditKpi;
}

export function KpiSupplierCreditCard({
  supplierCredit,
}: KpiSupplierCreditCardProps) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <KpiSecondaryCard
        label="Crédito proveedores"
        ivaBase="sin"
        value={formatMoneda(supplierCredit.total)}
        icon="bi-wallet2"
        variant="success"
        onClick={() => setModalOpen(true)}
      />

      <SupplierCreditModal
        show={modalOpen}
        supplierCredit={supplierCredit}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
