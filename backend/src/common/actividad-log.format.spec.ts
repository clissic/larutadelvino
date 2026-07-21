import {
  buildUsuarioNombre,
  formatActividadFecha,
  formatActividadHora,
} from './actividad-log.format';

describe('actividad-log.format', () => {
  const sampleDate = new Date('2025-07-15T15:30:00.000Z');

  it('formatea fecha dd/mm/aaaa', () => {
    const fecha = formatActividadFecha(sampleDate);
    expect(fecha).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
  });

  it('formatea hora HH:mm', () => {
    const hora = formatActividadHora(sampleDate);
    expect(hora).toMatch(/^\d{2}:\d{2}$/);
  });

  it('arma nombre completo del usuario', () => {
    expect(buildUsuarioNombre('Juan', 'Pérez')).toBe('Juan Pérez');
  });
});
