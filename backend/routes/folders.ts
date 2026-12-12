import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middleware/auth.ts';
import {
  getFolderPhysicalSegments,
  readDatabase,
  resolveInsideUploads,
  writeDatabase,
} from '../storage/db.ts';
import type { FolderRecord } from '../types.ts';

const router = Router();

const FOLDER_NAME_REGEX = /^[a-zA-Z0-9_\- ]{1,60}$/;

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

router.post('/', requireAuth, requireAdmin, (req, res) => {
  const bucketId = typeof req.body?.bucketId === 'string' ? req.body.bucketId.trim() : '';
  const parentIdRaw = typeof req.body?.parentId === 'string' ? req.body.parentId.trim() : '';
  const parentId = parentIdRaw || null;
  const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';

  if (!bucketId) {
    res.status(400).json({ error: 'Bucket tujuan wajib dipilih.' });
    return;
  }

  if (!FOLDER_NAME_REGEX.test(rawName) || rawName === '.' || rawName === '..') {
    res.status(400).json({
      error:
        'Nama folder hanya boleh berisi huruf, angka, spasi, underscore (_), dan tanda hubung (-) maksimal 60 karakter.',
    });
    return;
  }

  const db = readDatabase();
  const bucket = db.buckets.find((b) => b.id === bucketId);
  if (!bucket) {
    res.status(404).json({ error: 'Bucket tidak ditemukan.' });
    return;
  }

  if (parentId) {
    const parentFolder = db.folders.find((f) => f.id === parentId && f.bucketId === bucket.id);
    if (!parentFolder) {
      res.status(404).json({ error: 'Folder induk tidak ditemukan.' });
      return;
    }
  }

  const duplicate = db.folders.some(
    (f) =>
      f.bucketId === bucket.id &&
      f.parentId === parentId &&
      f.name.toLowerCase() === rawName.toLowerCase(),
  );
  if (duplicate) {
    res.status(409).json({ error: `Folder "${rawName}" sudah ada di lokasi ini.` });
    return;
  }

  const parentSegments = getFolderPhysicalSegments(db.folders, parentId);
  const folderRelPath = path.join(bucket.name, ...parentSegments, rawName);
  const folderAbsPath = resolveInsideUploads(folderRelPath);
  fs.mkdirSync(folderAbsPath, { recursive: true });

  const newFolder: FolderRecord = {
    id: `fld-${crypto.randomBytes(6).toString('hex')}`,
    bucketId: bucket.id,
    parentId,
    name: rawName,
    createdAt: new Date().toISOString(),
  };

  db.folders.push(newFolder);
  writeDatabase(db);

  res.status(201).json({ folder: newFolder });
});

router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const folderId = String(req.params.id || '').trim();
  const db = readDatabase();
  const targetFolder = db.folders.find((f) => f.id === folderId);

  if (!targetFolder) {
    res.status(404).json({ error: 'Folder tidak ditemukan.' });
    return;
  }

  const bucket = db.buckets.find((b) => b.id === targetFolder.bucketId);
  if (bucket) {
    const segments = getFolderPhysicalSegments(db.folders, targetFolder.id);
    const folderAbsPath = resolveInsideUploads(path.join(bucket.name, ...segments));
    if (fs.existsSync(folderAbsPath)) {
      fs.rmSync(folderAbsPath, { recursive: true, force: true });
    }
  }

  const deletedIds = collectDescendantFolderIds(db.folders, targetFolder.id);
  db.folders = db.folders.filter((f) => !deletedIds.has(f.id));
  db.files = db.files.filter((file) => !file.folderId || !deletedIds.has(file.folderId));
  writeDatabase(db);

  res.json({ ok: true, deletedId: folderId });
});

export default router;
