import type { DashboardData } from '../../types/dashboard';
import {
  formatCantidad,
  formatMoneda,
} from '../../types/dashboard';
import { CollectionsVsSalesChart } from './CollectionsVsSalesChart';
import { DashboardChartCard } from './DashboardChartCard';
import { DashboardSection } from './DashboardSection';
import { KpiAccountsPayableCard } from './KpiAccountsPayableCard';
import { KpiLowStockCard } from './KpiLowStockCard';
import { KpiMonthlyOrdersCard } from './KpiMonthlyOrdersCard';
import { KpiOverdueCustomersCard } from './KpiOverdueCustomersCard';
import { KpiGrossProfitPrimaryCard, KpiSalesMonthPrimaryCard } from './KpiFinancialPrimaryCards';
import { KpiCatalogMarginCard } from './KpiCatalogMarginCard';
import { KpiGrossMarginCard } from './KpiGrossMarginCard';
import { KpiSalesCollectionsGroup } from './KpiSalesCollectionsGroup';
import { KpiPurchasesMonthCard } from './KpiPurchasesMonthCard';
import { KpiSecondaryCard } from './KpiSecondaryCard';
import { KpiStockRotationCard } from './KpiStockRotationCard';
import { KpiStockValueCard } from './KpiStockValueCard';
import { KpiSupplierCreditCard } from './KpiSupplierCreditCard';
import { MonthlyHistoryChart } from './MonthlyHistoryChart';
import { PurchasesByDayChart } from './PurchasesByDayChart';
import { SalesByCategoryChart } from './SalesByCategoryChart';
import { SalesByDayChart } from './SalesByDayChart';
import { SalesByLocationChart } from './SalesByLocationChart';
import { SalesByPaymentMethodChart } from './SalesByPaymentMethodChart';
import { SalesVsPurchasesChart } from './SalesVsPurchasesChart';
import { StockByLocationChart } from './StockByLocationChart';
import { TopProductsChart } from './TopProductsChart';
import { TopSuppliersChart } from './TopSuppliersChart';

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
          <KpiSalesMonthPrimaryCard
            data={{
              salesCurrentMonth: data.salesCurrentMonth,
              ordersCurrentMonth: data.ordersCurrentMonth,
              averageTicket: data.averageTicket,
              periodComparison: data.periodComparison,
            }}
          />
          <KpiGrossProfitPrimaryCard
            data={{
              profitCurrentMonth: data.profitCurrentMonth,
              merchandiseNetSales: data.merchandiseNetSales,
              costOfGoodsSold: data.costOfGoodsSold,
              periodComparison: data.periodComparison,
            }}
          />
          <KpiSalesCollectionsGroup
            accountsReceivableDetail={data.accountsReceivableDetail}
            collectionsThisMonth={data.collectionsThisMonth}
            periodComparison={data.periodComparison}
          />
        </div>
      </DashboardSection>

      <DashboardSection
        title="Márgenes"
        description="Indicadores porcentuales de ganancia: real del mes y teórico del catálogo"
        className="mb-4"
      >
        <div className="row g-3 g-lg-4">
          <KpiGrossMarginCard
            data={{
              grossMarginPercent: data.grossMarginPercent,
              merchandiseNetSales: data.merchandiseNetSales,
              profitCurrentMonth: data.profitCurrentMonth,
              costOfGoodsSold: data.costOfGoodsSold,
              periodComparison: data.periodComparison,
            }}
          />
          <KpiCatalogMarginCard catalogMargin={data.catalogMargin} />
        </div>
      </DashboardSection>

      <DashboardSection
        title="Compras y proveedores"
        description="Compras, créditos y cuentas por pagar"
        className="mb-4"
      >
        <div className="row row-cols-2 row-cols-lg-3 row-cols-xl-5 g-3">
          <KpiPurchasesMonthCard purchases={data.purchasesThisMonth} />
          <KpiAccountsPayableCard accountsPayable={data.accountsPayable} />
          <KpiSupplierCreditCard supplierCredit={data.supplierCredit} />
          <KpiSecondaryCard
            label="Crédito aplicado"
            ivaBase="sin"
            value={formatMoneda(data.creditAppliedThisMonth)}
            icon="bi-arrow-down-circle"
            variant="success"
            subtitle="En compras del mes"
          />
          <KpiSecondaryCard
            label="NC confirmadas"
            value={formatCantidad(data.creditNotesThisMonth.count)}
            icon="bi-file-earmark-minus"
            variant="info"
            subtitle={`Subtotal s/IVA ${formatMoneda(data.creditNotesThisMonth.subtotal)}`}
            linkTo="/notas-credito"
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
        title="Tendencias"
        description="Evolución histórica y flujo del mes"
        className="mb-4 mb-lg-5"
      >
        <div className="row g-3 g-lg-4">
          <div className="col-12">
            <DashboardChartCard
              title="Histórico mensual"
              description="Ventas (c/IVA), ganancia bruta (s/IVA) y cuentas por cobrar (c/IVA) — últimos 12 meses"
            >
              <MonthlyHistoryChart data={data.monthlyHistory} />
            </DashboardChartCard>
          </div>

          <div className="col-12 col-lg-6">
            <DashboardChartCard
              title="Ventas por día"
              description="Monto vendido (c/IVA), acumulado y cantidad de pedidos"
            >
              <SalesByDayChart data={data.salesByDay} />
            </DashboardChartCard>
          </div>

          <div className="col-12 col-lg-6">
            <DashboardChartCard
              title="Compras por día"
              description="Monto de compras recibidas (c/IVA)"
              isEmpty={data.purchasesByDay.every((item) => item.total === 0)}
              emptyMessage="Sin compras recibidas en el período."
            >
              <PurchasesByDayChart data={data.purchasesByDay} />
            </DashboardChartCard>
          </div>

          <div className="col-12 col-lg-6">
            <DashboardChartCard
              title="Ventas vs compras"
              description="Ventas (c/IVA) vs compras (c/IVA) por día"
            >
              <SalesVsPurchasesChart
                salesByDay={data.salesByDay}
                purchasesByDay={data.purchasesByDay}
              />
            </DashboardChartCard>
          </div>

          <div className="col-12 col-lg-6">
            <DashboardChartCard
              title="Cobrado vs facturado"
              description="Cobranzas (c/IVA) vs total vendido (c/IVA)"
            >
              <CollectionsVsSalesChart
                salesTotal={data.salesCurrentMonth}
                collectionsTotal={data.collectionsThisMonth.total}
              />
            </DashboardChartCard>
          </div>
        </div>
      </DashboardSection>

      <DashboardSection
        title="Análisis de ventas"
        description="Composición y ranking del período"
        className="mb-4 mb-lg-5"
      >
        <div className="row g-3 g-lg-4">
          <div className="col-12 col-lg-8">
            <DashboardChartCard
              title="Top 10 productos"
              description="Ranking por unidades o monto vendido (s/IVA)"
              tall
              isEmpty={data.topProducts.length === 0}
              emptyMessage="Sin ventas de productos en el período."
            >
              <TopProductsChart data={data.topProducts} />
            </DashboardChartCard>
          </div>

          <div className="col-12 col-lg-4">
            <DashboardChartCard
              title="Ventas por categoría"
              description="Distribución del monto vendido (s/IVA)"
              tall
              isEmpty={data.salesByCategory.length === 0}
              emptyMessage="Sin ventas por categoría en el período."
            >
              <SalesByCategoryChart data={data.salesByCategory} />
            </DashboardChartCard>
          </div>

          <div className="col-12 col-md-6 col-lg-4">
            <DashboardChartCard
              title="Ventas por ubicación"
              description="Participación por depósito (c/IVA)"
              tall
              isEmpty={data.salesByLocation.length === 0}
              emptyMessage="Sin ventas por ubicación."
            >
              <SalesByLocationChart data={data.salesByLocation} />
            </DashboardChartCard>
          </div>

          <div className="col-12 col-md-6 col-lg-4">
            <DashboardChartCard
              title="Ventas por forma de pago"
              description="Contado vs cuenta corriente (c/IVA)"
              tall
              isEmpty={data.salesByPaymentMethod.length === 0}
              emptyMessage="Sin datos de forma de pago."
            >
              <SalesByPaymentMethodChart data={data.salesByPaymentMethod} />
            </DashboardChartCard>
          </div>

          <div className="col-12 col-lg-4">
            <DashboardChartCard
              title="Top proveedores"
              description="Por monto comprado en el mes (c/IVA)"
              tall
              isEmpty={data.topSuppliers.length === 0}
              emptyMessage="Sin compras en el período."
            >
              <TopSuppliersChart data={data.topSuppliers} />
            </DashboardChartCard>
          </div>
        </div>
      </DashboardSection>

      <DashboardSection
        title="Inventario"
        description="Distribución del valor de stock"
      >
        <div className="row g-3 g-lg-4">
          <div className="col-12 col-lg-6">
            <DashboardChartCard
              title="Valor de stock por ubicación"
              description="Participación del inventario por depósito (s/IVA)"
              tall
              isEmpty={data.stockByLocation.length === 0}
              emptyMessage="Sin stock valorizado."
            >
              <StockByLocationChart data={data.stockByLocation} />
            </DashboardChartCard>
          </div>
        </div>
      </DashboardSection>
    </>
  );
}
