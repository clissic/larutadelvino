import { PageHeader, PagePlaceholder } from '../components/ui/PagePlaceholder';

export function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Resumen general del negocio"
      />
      <PagePlaceholder
        title="Dashboard"
        description="Los indicadores y métricas se implementarán próximamente."
        icon="bi-speedometer2"
      />
    </>
  );
}
