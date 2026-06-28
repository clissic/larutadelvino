import type { DashboardData } from '../../types/dashboard';
import { formatCantidad, formatMoneda } from '../../types/dashboard';
import { KpiPrimaryCard } from './KpiPrimaryCard';

interface KpiSalesCollectionsGroupProps {
  accountsReceivableDetail: DashboardData['accountsReceivableDetail'];
  collectionsThisMonth: DashboardData['collectionsThisMonth'];
  periodComparison: DashboardData['periodComparison'];
}

export function KpiSalesCollectionsGroup({
  accountsReceivableDetail,
  collectionsThisMonth,
  periodComparison,
}: KpiSalesCollectionsGroupProps) {
  return (
    <div className="col-12 col-xl">
      <article className="dashboard-card dashboard-kpi-group h-100">
        <div className="card-body p-3 p-lg-4 h-100">
          <div className="row g-2 g-md-3 h-100">
            <div className="col-12 col-sm-6">
              <KpiPrimaryCard
                embedded
                label="Cobrado en el mes"
                ivaBase="con"
                value={formatMoneda(collectionsThisMonth.total)}
                icon="bi-piggy-bank"
                accent="info"
                subtitle={`${formatCantidad(collectionsThisMonth.count)} cobranzas`}
                linkTo="/caja/cobranzas"
              />
            </div>
            <div className="col-12 col-sm-6">
              <KpiPrimaryCard
                embedded
                label="Cuentas por cobrar"
                ivaBase="con"
                value={formatMoneda(accountsReceivableDetail.total)}
                icon="bi-cash-coin"
                accent="warning"
                subtitle={
                  accountsReceivableDetail.overdue > 0
                    ? `Vencido (c/IVA): ${formatMoneda(accountsReceivableDetail.overdue)}`
                    : 'Sin saldo vencido'
                }
                changePercent={periodComparison.accountsReceivableChangePercent}
                linkTo="/caja/cobranzas"
              />
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
