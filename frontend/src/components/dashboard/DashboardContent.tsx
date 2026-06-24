import type { DashboardData } from '../../types/dashboard';
import { formatMoneda } from '../../types/dashboard';
import { DashboardChartCard } from './DashboardChartCard';
import { DashboardSection } from './DashboardSection';
import { KpiLowStockCard } from './KpiLowStockCard';
import { KpiMonthlyOrdersCard } from './KpiMonthlyOrdersCard';
import { KpiOverdueCustomersCard } from './KpiOverdueCustomersCard';
import { KpiPrimaryCard } from './KpiPrimaryCard';
import { KpiStockRotationCard } from './KpiStockRotationCard';
import { KpiStockValueCard } from './KpiStockValueCard';
import { SalesByCategoryChart } from './SalesByCategoryChart';
import { SalesByDayChart } from './SalesByDayChart';
import { TopProductsChart } from './TopProductsChart';

interface DashboardContentProps {
  data: DashboardData;
}

export function DashboardContent({ data }: DashboardContentProps) {
  return (
    <>
      <DashboardSection
        title="Indicadores principales"
        description="Métricas financieras del período"
        className="mb-4"
      >
        <div className="row g-3 g-lg-4">
          <KpiPrimaryCard
            label="Ventas del mes"
            value={formatMoneda(data.salesCurrentMonth)}
            icon="bi-receipt"
            accent="primary"
          />
          <KpiPrimaryCard
            label="Ganancia bruta del mes"
            value={formatMoneda(data.profitCurrentMonth)}
            icon="bi-graph-up-arrow"
            accent="success"
          />
          <KpiPrimaryCard
            label="Cuentas por cobrar"
            value={formatMoneda(data.accountsReceivable)}
            icon="bi-cash-coin"
            accent="warning"
          />
        </div>
      </DashboardSection>

      <DashboardSection
        title="Operaciones"
        description="Stock, cobranzas y pedidos"
        className="mb-4 mb-lg-5"
      >
        <div className="row row-cols-2 row-cols-lg-3 row-cols-xl-5 g-3">
          <KpiStockValueCard stockValue={data.stockValue} />
          <KpiStockRotationCard rotation={data.stockRotation} />
          <KpiLowStockCard lowStock={data.lowStock} />
          <KpiOverdueCustomersCard overdueCustomers={data.overdueCustomers} />
          <KpiMonthlyOrdersCard monthlyOrders={data.monthlyOrders} />
        </div>
      </DashboardSection>

      <DashboardSection
        title="Análisis"
        description="Tendencias y composición de ventas"
      >
        <div className="row g-3 g-lg-4">
          <div className="col-12">
            <DashboardChartCard
              title="Ventas por día"
              description="Evolución diaria del monto facturado"
            >
              <SalesByDayChart data={data.salesByDay} />
            </DashboardChartCard>
          </div>

          <div className="col-12 col-lg-7">
            <DashboardChartCard
              title="Top 10 productos más vendidos"
              description="Ranking por unidades vendidas"
              tall
              isEmpty={data.topProducts.length === 0}
              emptyMessage="Sin ventas de productos en el período."
            >
              <TopProductsChart data={data.topProducts} />
            </DashboardChartCard>
          </div>

          <div className="col-12 col-lg-5">
            <DashboardChartCard
              title="Ventas por categoría"
              description="Distribución del monto vendido"
              tall
              isEmpty={data.salesByCategory.length === 0}
              emptyMessage="Sin ventas por categoría en el período."
            >
              <SalesByCategoryChart data={data.salesByCategory} />
            </DashboardChartCard>
          </div>
        </div>
      </DashboardSection>
    </>
  );
}
