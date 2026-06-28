export interface WeekOption {
  anio: number;
  semana: number;
  label: string;
}

function getISOWeekFromDate(date: Date): { anio: number; semana: number } {
  const utc = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(utc.getUTCFullYear(), 0, 1);
  const semana = Math.ceil(((utc.getTime() - yearStart) / 86_400_000 + 1) / 7);

  return { anio: utc.getUTCFullYear(), semana };
}

function resolveISOWeekDates(anio: number, semana: number): { desde: Date; hasta: Date } {
  const jan4 = new Date(Date.UTC(anio, 0, 4));
  const dayOfWeek = jan4.getUTCDay() || 7;
  const mondayWeek1 = new Date(jan4);
  mondayWeek1.setUTCDate(jan4.getUTCDate() - dayOfWeek + 1);

  const desde = new Date(mondayWeek1);
  desde.setUTCDate(mondayWeek1.getUTCDate() + (semana - 1) * 7);

  const hasta = new Date(desde);
  hasta.setUTCDate(desde.getUTCDate() + 6);

  return { desde, hasta };
}

function formatWeekLabel(anio: number, semana: number): string {
  const { desde, hasta } = resolveISOWeekDates(anio, semana);
  const desdeLabel = desde.toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  const hastaLabel = hasta.toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return `Semana ${semana} · ${desdeLabel} – ${hastaLabel}`;
}

export function getCurrentISOWeek(): { anio: number; semana: number } {
  return getISOWeekFromDate(new Date());
}

export function buildWeekOptions(count = 26): WeekOption[] {
  const options: WeekOption[] = [];
  const now = new Date();

  for (let i = 0; i < count; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - i * 7);
    const { anio, semana } = getISOWeekFromDate(date);

    if (options.some((option) => option.anio === anio && option.semana === semana)) {
      continue;
    }

    options.push({
      anio,
      semana,
      label: formatWeekLabel(anio, semana),
    });
  }

  return options;
}

export function resolveMontoLinea(
  modo: 'PORCENTAJE' | 'MONTO_FIJO',
  valor: number,
  gananciaBruta: number,
): number {
  if (modo === 'PORCENTAJE') {
    return Math.round(Math.max(0, gananciaBruta) * (valor / 100) * 100) / 100;
  }

  return Math.round(valor * 100) / 100;
}
