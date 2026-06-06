import 'dotenv/config';

export const env = {
  PORT: Number(process.env.PORT ?? 3333),
  // aceita lista separada por vírgula; localhost e 127.0.0.1 são equivalentes no dev
  CORS_ORIGINS: (process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((o) => o.trim()),
};
