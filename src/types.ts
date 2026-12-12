export type Role = 'admin' | 'user';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface BucketItem {
  id: string;
  name: string;
  description: string;
  isDefault: boolean;
  createdAt: string;
  folderCount: number;
  fileCount: number;
  itemCount: number;
  rootItemsCount: number;
  totalBytes: number;
}

export interface StorageSummary {
  totalBytes: number;
  bucketCount: number;
  totalFiles: number;
}

export interface FolderItem {
  id: string;
  bucketId: string;
  parentId: string | null;
  name: string;
  createdAt: string;
  fileCount?: number;
  subFolderCount?: number;
}

export interface FileItem {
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
  bucketName?: string;
  folderPath?: string;
  displayPath?: string;
}

export interface BreadcrumbItem {
  id: string;
  name: string;
}

export interface DirectoryListingResponse {
  bucket: BucketItem;
  currentFolderId: string | null;
  breadcrumbs: BreadcrumbItem[];
  folders: FolderItem[];
  files: FileItem[];
}
