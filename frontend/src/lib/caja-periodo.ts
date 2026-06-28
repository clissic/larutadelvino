const MESES_LABEL = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export interface CajaPeriodo {
  mes: number;
  anio: number;
}

export interface CajaPeriodoOption extends CajaPeriodo {
  label: string;
}

export function buildPeriodOptions(): CajaPeriodoOption[] {
  const options: CajaPeriodoOption[] = [];
  const now = new Date();

  for (let i = 0; i < 24; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const mes = date.getMonth() + 1;
    const anio = date.getFullYear();
    options.push({
      mes,
      anio,
      label: `${MESES_LABEL[mes - 1]} ${anio}`,
    });
  }

  return options;
}

export function currentPeriod(): CajaPeriodo {
  const now = new Date();
  return { mes: now.getMonth() + 1, anio: now.getFullYear() };
}

export function periodValue(periodo: CajaPeriodo): string {
  return `${periodo.anio}-${periodo.mes}`;
}

export function parsePeriodValue(value: string): CajaPeriodo {
  const [anio, mes] = value.split('-').map(Number);
  return { mes, anio };
}
