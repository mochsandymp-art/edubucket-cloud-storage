import type {
  AuthUser,
  BucketItem,
  DirectoryListingResponse,
  FileItem,
  FolderItem,
  StorageSummary,
} from '../types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, { ...options, headers });
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : { error: await response.text() };

  if (!response.ok) {
    throw new ApiError(
      data?.error || 'Terjadi kesalahan saat menghubungi server.',
      response.status,
    );
  }
  return data as T;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(mb >= 100 ? 1 : 2)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export const apiClient = {
  login(email: string, password: string) {
    return requestJson<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  logout(token: string) {
    return requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }, token);
  },

  getBuckets(token: string) {
    return requestJson<{ buckets: BucketItem[]; summary: StorageSummary }>(
      '/api/buckets',
      {},
      token,
    );
  },

  createBucket(token: string, name: string, description: string) {
    return requestJson<{ bucket: BucketItem }>(
      '/api/buckets',
      {
        method: 'POST',
        body: JSON.stringify({ name, description }),
      },
      token,
    );
  },

  deleteBucket(token: string, bucketId: string) {
    return requestJson<{ ok: boolean }>(
      `/api/buckets/${encodeURIComponent(bucketId)}`,
      { method: 'DELETE' },
      token,
    );
  },

  listDirectory(token: string, bucketId: string, folderId: string | null) {
    const params = new URLSearchParams({ bucketId });
    if (folderId) params.set('folderId', folderId);
    return requestJson<DirectoryListingResponse>(
      `/api/files?${params.toString()}`,
      {},
      token,
    );
  },

  createFolder(token: string, bucketId: string, parentId: string | null, name: string) {
    return requestJson<{ folder: FolderItem }>(
      '/api/folders',
      {
        method: 'POST',
        body: JSON.stringify({ bucketId, parentId, name }),
      },
      token,
    );
  },

  deleteFolder(token: string, folderId: string) {
    return requestJson<{ ok: boolean }>(
      `/api/folders/${encodeURIComponent(folderId)}`,
      { method: 'DELETE' },
      token,
    );
  },

  uploadFiles(
    token: string,
    bucketId: string,
    folderId: string | null,
    files: File[],
  ) {
    const params = new URLSearchParams();
    if (folderId) params.set('folderId', folderId);
    const queryStr = params.toString() ? `?${params.toString()}` : '';
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    return requestJson<{ files: FileItem[] }>(
      `/api/buckets/${encodeURIComponent(bucketId)}/files${queryStr}`,
      {
        method: 'POST',
        body: formData,
      },
      token,
    );
  },

  searchFiles(
    token: string,
    query: string,
    scope: 'current' | 'all',
    bucketId?: string,
    folderId?: string | null,
  ) {
    const params = new URLSearchParams({
      q: query,
      scope,
    });
    if (bucketId) params.set('bucketId', bucketId);
    if (folderId) params.set('folderId', folderId);
    return requestJson<{ results: FileItem[]; total: number }>(
      `/api/files/search?${params.toString()}`,
      {},
      token,
    );
  },

  deleteFile(token: string, fileId: string) {
    return requestJson<{ ok: boolean }>(
      `/api/files/${encodeURIComponent(fileId)}`,
      { method: 'DELETE' },
      token,
    );
  },

  async fetchFileBlob(token: string, fileId: string, mode: 'preview' | 'download'): Promise<Blob> {
    const response = await fetch(`/api/files/${encodeURIComponent(fileId)}/${mode}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      let msg = 'Gagal mengambil berkas dari server.';
      try {
        const json = await response.json();
        if (json?.error) msg = json.error;
      } catch {
        // fallback message
      }
      throw new ApiError(msg, response.status);
    }
    return response.blob();
  },
};
