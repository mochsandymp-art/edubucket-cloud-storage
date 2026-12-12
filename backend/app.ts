import cors from 'cors';
import express from 'express';
import authRoutes from './routes/auth.ts';
import bucketRoutes from './routes/buckets.ts';
import fileRoutes from './routes/files.ts';
import folderRoutes from './routes/folders.ts';
import { ensureStorageInitialized } from './storage/db.ts';

export function createApiApp(): express.Express {
  ensureStorageInitialized();

  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigin = process.env.ALLOWED_ORIGIN?.trim();
  if (allowedOrigin) {
    app.use(
      cors({
        origin: allowedOrigin.split(',').map((o) => o.trim()),
        methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
      }),
    );
  }

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'edubucket-storage' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/buckets', bucketRoutes);
  app.use('/api/folders', folderRoutes);
  app.use('/api', fileRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  return app;
}
