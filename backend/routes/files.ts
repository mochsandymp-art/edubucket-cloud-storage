import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import {
  requireAdmin,
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import {
  resolveUploadDestination,
  uploadMiddleware,
} from '../middleware/upload.ts';
import {
  getFolderPhysicalSegments,
  readDatabase,
  resolveInsideUploads,
  writeDatabase,
} from '../storage/db.ts';
import type { FileRecord, FolderRecord } from '../types.ts';

const router = Router();

function buildBreadcrumbs(folders: FolderRecord[], folderId: string | null) {
  if (!folderId) return [];
  const byId = new Map(folders.map((f) => [f.id, f]));
  const chain: Array<{ id: string; name: string }> = [];
  let currentId: string | null = folderId;
  const visited = new Set<string>();

  while (currentId) {
    if (visited.has(currentId)) break;
    visited.add(currentId);
    const folder = byId.get(currentId);
    if (!folder) break;
    chain.unshift({ id: folder.id, name: folder.name });
    currentId = folder.parentId;
  }
  return chain;
}

function collectDescendantFolderIds(folders: FolderRecord[], rootId: string): Set<string> {
  const ids = new Set<string>([rootId]);
  let added = true;
  while (added) {
    added = false;
    for (const folder of folders) {
      if (folder.parentId && ids.has(folder.parentId) && !ids.has(folder.id)) {
        ids.add(folder.id);
        added = true;
      }
    }
  }
  return ids;
}

router.get('/files', requireAuth, (req, res) => {
  const bucketId = typeof req.query.bucketId === 'string' ? req.query.bucketId.trim() : '';
  const folderIdRaw = typeof req.query.folderId === 'string' ? req.query.folderId.trim() : '';
  const folderId = folderIdRaw || null;

  const db = readDatabase();
  const bucket = db.buckets.find((b) => b.id === bucketId);
  if (!bucket) {
    res.status(404).json({ error: 'Bucket tidak ditemukan.' });
    return;
  }

  if (folderId) {
    const currentFolder = db.folders.find((f) => f.id === folderId && f.bucketId === bucket.id);
    if (!currentFolder) {
      res.status(404).json({ error: 'Folder tidak ditemukan di dalam bucket ini.' });
      return;
    }
  }

  const folders = db.folders
    .filter((f) => f.bucketId === bucket.id && f.parentId === folderId)
    .map((folder) => {
      const descendantIds = collectDescendantFolderIds(db.folders, folder.id);
      const childFiles = db.files.filter(
        (file) => file.folderId && descendantIds.has(file.folderId),
      );
      const childFoldersCount = db.folders.filter((f) => f.parentId === folder.id).length;
      return {
        ...folder,
        fileCount: childFiles.length,
        subFolderCount: childFoldersCount,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'id'));

  const files = db.files
    .filter((file) => file.bucketId === bucket.id && file.folderId === folderId)
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));

  const breadcrumbs = buildBreadcrumbs(db.folders, folderId);

  res.json({
    bucket,
    currentFolderId: folderId,
    breadcrumbs,
    folders,
    files,
  });
});

router.get('/files/search', requireAuth, (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const scope = req.query.scope === 'current' ? 'current' : 'all';
  const bucketId = typeof req.query.bucketId === 'string' ? req.query.bucketId.trim() : '';
  const folderIdRaw = typeof req.query.folderId === 'string' ? req.query.folderId.trim() : '';
  const folderId = folderIdRaw || null;

  const db = readDatabase();
  const bucketMap = new Map(db.buckets.map((b) => [b.id, b]));

  let candidates = db.files;
  if (scope === 'current' && bucketId) {
    if (folderId) {
      const subtreeIds = collectDescendantFolderIds(db.folders, folderId);
      candidates = candidates.filter(
        (file) => file.bucketId === bucketId && file.folderId && subtreeIds.has(file.folderId),
      );
    } else {
      candidates = candidates.filter((file) => file.bucketId === bucketId);
    }
  }

  const matched = q
    ? candidates.filter((file) => file.originalName.toLowerCase().includes(q))
    : candidates;

  const results = matched
    .map((file) => {
      const bucket = bucketMap.get(file.bucketId);
      const segments = getFolderPhysicalSegments(db.folders, file.folderId);
      const displayPath = [bucket?.name || 'unknown', ...segments].join(' / ');
      return {
        ...file,
        bucketName: bucket?.name || 'unknown',
        folderPath: segments.join(' / '),
        displayPath,
      };
    })
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));

  res.json({ results, total: results.length });
});

router.post(
  '/buckets/:bucketId/files',
  requireAuth,
  requireAdmin,
  (req: Request, res: Response, next: NextFunction) => {
    uploadMiddleware.array('files', 10)(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            res.status(400).json({ error: 'Ukuran file maksimal adalah 25 MB per file.' });
            return;
          }
          res.status(400).json({ error: `Gagal mengunggah file: ${err.message}` });
          return;
        }
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Gagal memproses file unggahan.',
        });
        return;
      }
      next();
    });
  },
  (req: AuthenticatedRequest, res: Response) => {
    const uploadedFiles = (req.files as Express.Multer.File[]) || [];
    if (uploadedFiles.length === 0) {
      res.status(400).json({ error: 'Tidak ada file yang dipilih untuk diunggah.' });
      return;
    }

    let destination;
    try {
      destination = resolveUploadDestination(req);
    } catch (err) {
      for (const f of uploadedFiles) {
        if (fs.existsSync(f.path)) fs.unlinkSync(f.path);
      }
      res.status(404).json({
        error: err instanceof Error ? err.message : 'Lokasi bucket/folder tidak valid.',
      });
      return;
    }

    const db = readDatabase();
    const now = new Date().toISOString();
    const savedRecords: FileRecord[] = [];

    for (const file of uploadedFiles) {
      const ext = path.extname(file.originalname).toLowerCase();
      const relativePath = path
        .join(destination.relativeDir, file.filename)
        .split(path.sep)
        .join('/');

      const record: FileRecord = {
        id: `fil-${crypto.randomBytes(6).toString('hex')}`,
        bucketId: destination.bucketId,
        folderId: destination.folderId,
        originalName: file.originalname,
        storedName: file.filename,
        relativePath,
        size: file.size,
        mimeType: file.mimetype || 'application/octet-stream',
        extension: ext,
        uploadedBy: req.user?.email || 'admin@kampus.ac.id',
        uploadedAt: now,
      };
      db.files.push(record);
      savedRecords.push(record);
    }

    writeDatabase(db);
    res.status(201).json({ files: savedRecords });
  },
);

router.get('/files/:id/download', requireAuth, (req, res) => {
  const fileId = String(req.params.id || '').trim();
  const db = readDatabase();
  const file = db.files.find((f) => f.id === fileId);

  if (!file) {
    res.status(404).json({ error: 'File tidak ditemukan.' });
    return;
  }

  let absPath: string;
  try {
    absPath = resolveInsideUploads(file.relativePath);
  } catch {
    res.status(400).json({ error: 'Path file tidak valid.' });
    return;
  }

  if (!fs.existsSync(absPath)) {
    res.status(404).json({ error: 'Berkas fisik tidak ditemukan di penyimpanan server.' });
    return;
  }

  res.download(absPath, file.originalName);
});

router.get('/files/:id/preview', requireAuth, (req, res) => {
  const fileId = String(req.params.id || '').trim();
  const db = readDatabase();
  const file = db.files.find((f) => f.id === fileId);

  if (!file) {
    res.status(404).json({ error: 'File tidak ditemukan.' });
    return;
  }

  let absPath: string;
  try {
    absPath = resolveInsideUploads(file.relativePath);
  } catch {
    res.status(400).json({ error: 'Path file tidak valid.' });
    return;
  }

  if (!fs.existsSync(absPath)) {
    res.status(404).json({ error: 'Berkas fisik tidak ditemukan di penyimpanan server.' });
    return;
  }

  const safeDisplayName = path.basename(file.originalName).replace(/["\r\n]/g, '_');
  res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
  res.setHeader('Content-Disposition', `inline; filename="${safeDisplayName}"`);
  fs.createReadStream(absPath).pipe(res);
});

router.delete('/files/:id', requireAuth, requireAdmin, (req, res) => {
  const fileId = String(req.params.id || '').trim();
  const db = readDatabase();
  const idx = db.files.findIndex((f) => f.id === fileId);

  if (idx === -1) {
    res.status(404).json({ error: 'File tidak ditemukan.' });
    return;
  }

  const target = db.files[idx];
  try {
    const absPath = resolveInsideUploads(target.relativePath);
    if (fs.existsSync(absPath)) {
      fs.unlinkSync(absPath);
    }
  } catch {
    // Ignore invalid path on deletion fallback
  }

  db.files.splice(idx, 1);
  writeDatabase(db);

  res.json({ ok: true, deletedId: fileId });
});

export default router;
