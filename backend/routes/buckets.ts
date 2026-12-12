import crypto from 'node:crypto';
import fs from 'node:fs';
import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.ts';
import { readDatabase, resolveInsideUploads, writeDatabase } from '../storage/db.ts';

const router = Router();

const BUCKET_NAME_REGEX = /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/;

router.get('/', requireAuth, (_req, res) => {
  const db = readDatabase();

  const enrichedBuckets = db.buckets.map((bucket) => {
    const bucketFolders = db.folders.filter((f) => f.bucketId === bucket.id);
    const bucketFiles = db.files.filter((f) => f.bucketId === bucket.id);
    const totalBytes = bucketFiles.reduce((acc, file) => acc + file.size, 0);
    const rootItemsCount =
      bucketFolders.filter((f) => f.parentId === null).length +
      bucketFiles.filter((f) => f.folderId === null).length;

    return {
      ...bucket,
      folderCount: bucketFolders.length,
      fileCount: bucketFiles.length,
      itemCount: bucketFiles.length + bucketFolders.length,
      rootItemsCount,
      totalBytes,
    };
  });

  const totalBytes = db.files.reduce((acc, file) => acc + file.size, 0);

  res.json({
    buckets: enrichedBuckets,
    summary: {
      totalBytes,
      bucketCount: db.buckets.length,
      totalFiles: db.files.length,
    },
  });
});

router.post('/', requireAuth, requireAdmin, (req, res) => {
  const rawName = typeof req.body?.name === 'string' ? req.body.name.trim().toLowerCase() : '';
  const description =
    typeof req.body?.description === 'string' && req.body.description.trim()
      ? req.body.description.trim().slice(0, 140)
      : 'Penyimpanan dokumen institusi';

  if (!BUCKET_NAME_REGEX.test(rawName)) {
    res.status(400).json({
      error:
        'Nama bucket harus 3–50 karakter, hanya huruf kecil, angka, dan tanda hubung (-) tanpa spasi.',
    });
    return;
  }

  const db = readDatabase();
  const exists = db.buckets.some((b) => b.name.toLowerCase() === rawName);
  if (exists) {
    res.status(409).json({ error: `Bucket "${rawName}" sudah tersedia.` });
    return;
  }

  const bucketDir = resolveInsideUploads(rawName);
  fs.mkdirSync(bucketDir, { recursive: true });

  const newBucket = {
    id: `bkt-${crypto.randomBytes(6).toString('hex')}`,
    name: rawName,
    description,
    isDefault: false,
    createdAt: new Date().toISOString(),
  };

  db.buckets.push(newBucket);
  writeDatabase(db);

  res.status(201).json({
    bucket: {
      ...newBucket,
      folderCount: 0,
      fileCount: 0,
      itemCount: 0,
      rootItemsCount: 0,
      totalBytes: 0,
    },
  });
});

router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const bucketId = String(req.params.id || '').trim();
  const db = readDatabase();
  const targetIndex = db.buckets.findIndex((b) => b.id === bucketId);

  if (targetIndex === -1) {
    res.status(404).json({ error: 'Bucket tidak ditemukan.' });
    return;
  }

  const targetBucket = db.buckets[targetIndex];
  const bucketDir = resolveInsideUploads(targetBucket.name);
  if (fs.existsSync(bucketDir)) {
    fs.rmSync(bucketDir, { recursive: true, force: true });
  }

  db.buckets.splice(targetIndex, 1);
  db.folders = db.folders.filter((f) => f.bucketId !== bucketId);
  db.files = db.files.filter((f) => f.bucketId !== bucketId);
  writeDatabase(db);

  res.json({ ok: true, deletedId: bucketId, deletedName: targetBucket.name });
});

export default router;
