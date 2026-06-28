import { useState } from 'react';
import type { DashboardData } from '../../types/dashboard';
import {
  formatCantidad,
  formatMoneda,
} from '../../types/dashboard';
import { GrossProfitInfoModal } from './GrossProfitInfoModal';
import { KpiPrimaryCard } from './KpiPrimaryCard';
import { MonthlySalesInfoModal } from './MonthlySalesInfoModal';

interface KpiSalesMonthPrimaryCardProps {
  data: Pick<
    DashboardData,
    | 'salesCurrentMonth'
    | 'ordersCurrentMonth'
    | 'averageTicket'
    | 'periodComparison'
  >;
}

export function KpiSalesMonthPrimaryCard({ data }: KpiSalesMonthPrimaryCardProps) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <KpiPrimaryCard
        columnClass="col-12 col-md-6 col-xl-3"
        label="Ventas del mes"
        ivaBase="con"
        value={formatMoneda(data.salesCurrentMonth)}
        icon="bi-receipt"
        accent="primary"
        subtitle={`${formatCantidad(data.ordersCurrentMonth)} pedidos · Ticket prom. (c/IVA) ${formatMoneda(data.averageTicket)}`}
        changePercent={data.periodComparison.salesChangePercent}
        onClick={() => setModalOpen(true)}
      />

      <MonthlySalesInfoModal
        show={modalOpen}
        salesTotal={data.salesCurrentMonth}
        ordersCount={data.ordersCurrentMonth}
        averageTicket={data.averageTicket}
        periodComparison={data.periodComparison}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}

interface KpiGrossProfitPrimaryCardProps {
  data: Pick<
    DashboardData,
    'profitCurrentMonth' | 'merchandiseNetSales' | 'costOfGoodsSold' | 'periodComparison'
  >;
}

export function KpiGrossProfitPrimaryCard({ data }: KpiGrossProfitPrimaryCardProps) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <KpiPrimaryCard
        columnClass="col-12 col-md-6 col-xl-3"
        label="Ganancia bruta del mes"
        ivaBase="sin"
        value={formatMoneda(data.profitCurrentMonth)}
        icon="bi-graph-up-arrow"
        accent="success"
        subtitle={`CPV (s/IVA) ${formatMoneda(data.costOfGoodsSold)}`}
        changePercent={data.periodComparison.profitChangePercent}
        onClick={() => setModalOpen(true)}
      />

      <GrossProfitInfoModal
        show={modalOpen}
        merchandiseNetSales={data.merchandiseNetSales}
        grossProfit={data.profitCurrentMonth}
        costOfGoodsSold={data.costOfGoodsSold}
        periodComparison={data.periodComparison}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
