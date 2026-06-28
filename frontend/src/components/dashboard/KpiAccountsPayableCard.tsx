import { useState } from 'react';
import type { AccountsPayableKpi } from '../../types/dashboard';
import { formatMoneda } from '../../types/dashboard';
import { AccountsPayableModal } from './AccountsPayableModal';
import { KpiSecondaryCard } from './KpiSecondaryCard';

interface KpiAccountsPayableCardProps {
  accountsPayable: AccountsPayableKpi;
}

export function KpiAccountsPayableCard({
  accountsPayable,
}: KpiAccountsPayableCardProps) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <KpiSecondaryCard
        label="Cuentas por pagar"
        ivaBase="con"
        value={formatMoneda(accountsPayable.total)}
        icon="bi-credit-card"
        variant="warning"
        subtitle={
          accountsPayable.overdue > 0
            ? `Vencido (c/IVA): ${formatMoneda(accountsPayable.overdue)}`
            : undefined
        }
        onClick={() => setModalOpen(true)}
      />

      <AccountsPayableModal
        show={modalOpen}
        accountsPayable={accountsPayable}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
