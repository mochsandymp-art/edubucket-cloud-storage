import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { BucketRecord, DatabaseSchema, FolderRecord, UserAccount } from '../types.ts';

const IS_VERCEL = Boolean(process.env.VERCEL);

export const STORAGE_ROOT = IS_VERCEL
  ? path.resolve('/tmp', 'edubucket-data')
  : process.cwd();

export const DB_PATH = path.resolve(STORAGE_ROOT, 'database.json');
export const UPLOADS_DIR = path.resolve(STORAGE_ROOT, 'uploads');

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuffer.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expectedBuffer);
}

const DEFAULT_BUCKETS: Array<{
  name: string;
  description: string;
  folders: string[];
}> = [
  {
    name: 'bucket-akademik',
    description: 'Penyimpanan data mahasiswa',
    folders: ['Data_Mahasiswa', 'Data_Nilai', 'Kartu_Rencana_Studi', 'Transkrip_Nilai'],
  },
  {
    name: 'bucket-dosen',
    description: 'Penyimpanan data dosen',
    folders: ['Data_Dosen', 'RPS', 'Materi_Pengajaran'],
  },
  {
    name: 'bucket-materi',
    description: 'Penyimpanan materi perkuliahan',
    folders: ['Modul_Kuliah', 'Slide_Presentasi', 'Tugas_Praktikum'],
  },
  {
    name: 'bucket-administrasi',
    description: 'Dokumen administrasi',
    folders: ['Surat_Keputusan', 'Jadwal_Kuliah', 'Kalender_Akademik'],
  },
  {
    name: 'bucket-arsip',
    description: 'Penyimpanan arsip akademik',
    folders: ['Arsip_Skripsi', 'Arsip_Yudisium', 'Laporan_Tahunan'],
  },
];

function createSeedDatabase(): DatabaseSchema {
  const now = new Date().toISOString();

  const adminPassword = process.env.ADMIN_DEMO_PASSWORD || 'admin123';
  const userPassword = process.env.USER_DEMO_PASSWORD || 'user123';

  const adminCreds = hashPassword(adminPassword);
  const userCreds = hashPassword(userPassword);

  const users: UserAccount[] = [
    {
      id: 'usr-admin-01',
      email: 'admin@kampus.ac.id',
      name: 'Administrator Kampus',
      role: 'admin',
      passwordSalt: adminCreds.salt,
      passwordHash: adminCreds.hash,
    },
    {
      id: 'usr-user-01',
      email: 'user@kampus.ac.id',
      name: 'Pengguna Akademik',
      role: 'user',
      passwordSalt: userCreds.salt,
      passwordHash: userCreds.hash,
    },
  ];

  const buckets: BucketRecord[] = [];
  const folders: FolderRecord[] = [];

  for (const item of DEFAULT_BUCKETS) {
    const bucketId = `bkt-${item.name}`;
    buckets.push({
      id: bucketId,
      name: item.name,
      description: item.description,
      isDefault: true,
      createdAt: now,
    });

    const bucketDir = resolveInsideUploads(item.name);
    fs.mkdirSync(bucketDir, { recursive: true });

    for (const folderName of item.folders) {
      folders.push({
        id: `fld-${item.name}-${folderName.toLowerCase()}`,
        bucketId,
        parentId: null,
        name: folderName,
        createdAt: now,
      });
      const folderDir = resolveInsideUploads(path.join(item.name, folderName));
      fs.mkdirSync(folderDir, { recursive: true });
    }
  }

  return {
    users,
    buckets,
    folders,
    files: [],
  };
}

export function resolveInsideUploads(relativePath: string): string {
  const cleanRel = relativePath.replace(/^[/\\]+/, '');
  const resolved = path.resolve(UPLOADS_DIR, cleanRel);
  if (resolved !== UPLOADS_DIR && !resolved.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Path traversal terdeteksi di luar direktori penyimpanan.');
  }
  return resolved;
}

export function ensureStorageInitialized(): void {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedDatabase();
    writeDatabase(seed);
  } else {
    const db = readDatabase();
    for (const bucket of db.buckets) {
      fs.mkdirSync(resolveInsideUploads(bucket.name), { recursive: true });
    }
  }
}

export function readDatabase(): DatabaseSchema {
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedDatabase();
    writeDatabase(seed);
    return seed;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  const parsed = JSON.parse(raw) as DatabaseSchema;
  return {
    users: Array.isArray(parsed.users) ? parsed.users : [],
    buckets: Array.isArray(parsed.buckets) ? parsed.buckets : [],
    folders: Array.isArray(parsed.folders) ? parsed.folders : [],
    files: Array.isArray(parsed.files) ? parsed.files : [],
  };
}

export function writeDatabase(data: DatabaseSchema): void {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const tempPath = `${DB_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, DB_PATH);
}

export function getFolderPhysicalSegments(
  folders: FolderRecord[],
  folderId: string | null,
): string[] {
  if (!folderId) return [];
  const byId = new Map(folders.map((f) => [f.id, f]));
  const segments: string[] = [];
  let currentId: string | null = folderId;
  const visited = new Set<string>();

  while (currentId) {
    if (visited.has(currentId)) break;
    visited.add(currentId);
    const folder = byId.get(currentId);
    if (!folder) break;
    segments.unshift(folder.name);
    currentId = folder.parentId;
  }
  return segments;
}
