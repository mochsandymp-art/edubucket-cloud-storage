export type Role = 'admin' | 'user';

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  role: Role;
  passwordSalt: string;
  passwordHash: string;
}

export interface SafeUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface BucketRecord {
  id: string;
  name: string;
  description: string;
  isDefault: boolean;
  createdAt: string;
}

export interface FolderRecord {
  id: string;
  bucketId: string;
  parentId: string | null;
  name: string;
  createdAt: string;
}

export interface FileRecord {
  id: string;
  bucketId: string;
  folderId: string | null;
  originalName: string;
  storedName: string;
  relativePath: string;
  size: number;
  mimeType: string;
  extension: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface DatabaseSchema {
  users: UserAccount[];
  buckets: BucketRecord[];
  folders: FolderRecord[];
  files: FileRecord[];
}

export interface AuthTokenPayload {
  userId: string;
  email: string;
  name: string;
  role: Role;
  exp: number;
}
