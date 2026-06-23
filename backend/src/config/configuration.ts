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
});
