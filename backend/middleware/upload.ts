import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import type { Request } from 'express';
import {
  getFolderPhysicalSegments,
  readDatabase,
  resolveInsideUploads,
} from '../storage/db.ts';

export const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.xlsx', '.jpg', '.jpeg']);

export const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
  'image/pjpeg',
]);

export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

function sanitizeFilename(originalName: string): string {
  const base = path.basename(originalName).replace(/[^\w.\-() ]+/g, '_').trim();
  return base || `dokumen_${Date.now()}`;
}

export function resolveUploadDestination(req: Request): {
  bucketId: string;
  folderId: string | null;
  relativeDir: string;
  absoluteDir: string;
} {
  const bucketId = String(req.params.bucketId || req.query.bucketId || '').trim();
  const folderIdRaw = String(req.query.folderId || '').trim();
  const folderId = folderIdRaw ? folderIdRaw : null;

  const db = readDatabase();
  const bucket = db.buckets.find((b) => b.id === bucketId);
  if (!bucket) {
    throw new Error('Bucket tujuan tidak ditemukan.');
  }

  if (folderId) {
    const folder = db.folders.find((f) => f.id === folderId && f.bucketId === bucket.id);
    if (!folder) {
      throw new Error('Folder tujuan tidak ditemukan di dalam bucket ini.');
    }
  }

  const folderSegments = getFolderPhysicalSegments(db.folders, folderId);
  const relativeDir = path.join(bucket.name, ...folderSegments);
  const absoluteDir = resolveInsideUploads(relativeDir);

  fs.mkdirSync(absoluteDir, { recursive: true });
  return { bucketId: bucket.id, folderId, relativeDir, absoluteDir };
}

const storage = multer.diskStorage({
  destination(req, _file, cb) {
    try {
      const target = resolveUploadDestination(req);
      cb(null, target.absoluteDir);
    } catch (err) {
      cb(err instanceof Error ? err : new Error('Gagal menentukan direktori tujuan.'), '');
    }
  },
  filename(_req, file, cb) {
    const cleanName = sanitizeFilename(file.originalname);
    const ext = path.extname(cleanName).toLowerCase();
    const stem = path.basename(cleanName, ext).slice(0, 80);
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    cb(null, `${stem}-${uniqueSuffix}${ext}`);
  },
});

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 10,
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(
        new Error(
          `Format file "${ext || 'tidak dikenal'}" tidak didukung. Hanya file .pdf, .docx, .xlsx, .jpg, dan .jpeg yang diizinkan.`,
        ),
      );
      return;
    }

    const mime = (file.mimetype || '').toLowerCase();
    if (mime && mime !== 'application/octet-stream' && !ALLOWED_MIME_TYPES.has(mime)) {
      cb(
        new Error(
          'Tipe MIME file tidak sesuai dengan ekstensi yang diizinkan (.pdf, .docx, .xlsx, .jpg, .jpeg).',
        ),
      );
      return;
    }

    cb(null, true);
  },
});
