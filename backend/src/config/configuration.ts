export default () => {
  const googleEmail = process.env.GOOGLE_EMAIL ?? process.env.MAIL_USER ?? '';
  const googlePass = process.env.GOOGLE_PASS ?? process.env.MAIL_PASS ?? '';
  const gmailConfigured = Boolean(googleEmail?.trim());

  return {
  port: parseInt(process.env.PORT ?? '3000', 10),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  database: {
    url: process.env.DATABASE_URL,
  },
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',').map((o) => o.trim()) ?? [
      'http://localhost:5173',
    ],
  },
  jwt: {
    secret: process.env.JWT_SECRET ?? 'cambiar-en-produccion',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  },
  dashboard: {
    diasCredito: parseInt(process.env.DASHBOARD_DIAS_CREDITO ?? '30', 10),
    stockUmbral: parseInt(process.env.DASHBOARD_STOCK_UMBRAL ?? '12', 10),
    stockRotationHigh: parseFloat(
      process.env.DASHBOARD_STOCK_ROTATION_HIGH ?? '0.67',
    ),
    stockRotationLow: parseFloat(
      process.env.DASHBOARD_STOCK_ROTATION_LOW ?? '0.25',
    ),
  },
  impuestos: {
    iva: parseFloat(process.env.IMPUESTOS_IVA ?? '22'),
  },
  mail: {
    host:
      process.env.MAIL_HOST ??
      (gmailConfigured ? 'smtp.gmail.com' : ''),
    port: parseInt(process.env.MAIL_PORT ?? '587', 10),
    secure: process.env.MAIL_SECURE === 'true',
    user: googleEmail,
    pass: googlePass,
    from:
      process.env.MAIL_FROM ??
      (gmailConfigured
        ? `La Ruta del Vino <${googleEmail}>`
        : 'La Ruta del Vino <noreply@localhost>'),
  },
  alerts: {
    enabled: process.env.ALERTS_ENABLED === 'true',
    to: (process.env.ALERTS_TO ?? '')
      .split(',')
      .map((email) => email.trim())
      .filter(Boolean),
    weeklyCron: process.env.ALERTS_WEEKLY_CRON ?? '0 20 * * 0',
    chequeCron: process.env.ALERTS_CHEQUE_CRON ?? '0 7 * * *',
    retentionDays: parseInt(process.env.ALERTS_RETENTION_DAYS ?? '30', 10),
  },
};
};