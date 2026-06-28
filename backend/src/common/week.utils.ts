export interface WeekRange {
  anio: number;
  semana: number;
  desde: Date;
  hasta: Date;
}

export function getISOWeekFromDate(date: Date): { anio: number; semana: number } {
  const utc = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(utc.getUTCFullYear(), 0, 1);
  const semana = Math.ceil(((utc.getTime() - yearStart) / 86_400_000 + 1) / 7);

  return { anio: utc.getUTCFullYear(), semana };
}

export function getCurrentISOWeek(): { anio: number; semana: number } {
  return getISOWeekFromDate(new Date());
}

export function resolveISOWeek(anio: number, semana: number): WeekRange {
  if (semana < 1 || semana > 53) {
    throw new Error('La semana ISO debe estar entre 1 y 53');
  }

  const jan4 = new Date(Date.UTC(anio, 0, 4));
  const dayOfWeek = jan4.getUTCDay() || 7;
  const mondayWeek1 = new Date(jan4);
  mondayWeek1.setUTCDate(jan4.getUTCDate() - dayOfWeek + 1);

  const desde = new Date(mondayWeek1);
  desde.setUTCDate(mondayWeek1.getUTCDate() + (semana - 1) * 7);

  const hasta = new Date(desde);
  hasta.setUTCDate(desde.getUTCDate() + 6);

  return { anio, semana, desde, hasta };
}

export function formatWeekLabel(week: WeekRange): string {
  const desde = week.desde.toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  const hasta = week.hasta.toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return `Semana ${week.semana} · ${desde} – ${hasta}`;
}
