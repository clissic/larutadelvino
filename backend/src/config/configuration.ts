export default () => ({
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
});
