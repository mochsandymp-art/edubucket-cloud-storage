import { useCallback, useEffect, useState } from 'react';
import { apiClient, ApiError } from './api/client';
import { LoginScreen } from './components/LoginScreen';
import {
  ConfirmDeleteModal,
  CreateBucketModal,
  CreateFolderModal,
  FilePreviewModal,
} from './components/Modals';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { WorkspacePanel } from './components/WorkspacePanel';
import type {
  AuthUser,
  BreadcrumbItem,
  BucketItem,
  FileItem,
  FolderItem,
  StorageSummary,
} from './types';

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  const [activeSection, setActiveSection] = useState<'storage' | 'buckets'>('storage');
  const [buckets, setBuckets] = useState<BucketItem[]>([]);
  const [summary, setSummary] = useState<StorageSummary>({
    totalBytes: 0,
    bucketCount: 0,
    totalFiles: 0,
  });

  const [selectedBucketId, setSelectedBucketId] = useState<string>('');
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loadingDir, setLoadingDir] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<'current' | 'all'>('all');
  const [searchResults, setSearchResults] = useState<FileItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [isCreateBucketOpen, setIsCreateBucketOpen] = useState(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'bucket' | 'folder' | 'file';
    id: string;
    name: string;
  } | null>(null);
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);

  const isAdmin = user?.role === 'admin';

  const handleSessionExpired = useCallback((err: unknown) => {
    if (err instanceof ApiError && err.status === 401) {
      setToken(null);
      setUser(null);
      return true;
    }
    return false;
  }, []);

  const loadBuckets = useCallback(
    async (authToken: string, preferredBucketId?: string) => {
      try {
        const res = await apiClient.getBuckets(authToken);
        setBuckets(res.buckets);
        setSummary(res.summary);

        setSelectedBucketId((prev) => {
          const candidate = preferredBucketId ?? prev;
          if (candidate && res.buckets.some((b) => b.id === candidate)) {
            return candidate;
          }
          return res.buckets[0]?.id || '';
        });
      } catch (err) {
        if (!handleSessionExpired(err)) {
          setStatusBanner({
            type: 'error',
            message: err instanceof Error ? err.message : 'Gagal memuat daftar bucket.',
          });
        }
      }
    },
    [handleSessionExpired],
  );

  const loadDirectory = useCallback(
    async (authToken: string, bucketId: string, folderId: string | null) => {
      if (!bucketId) {
        setFolders([]);
        setFiles([]);
        setBreadcrumbs([]);
        return;
      }
      setLoadingDir(true);
      try {
        const res = await apiClient.listDirectory(authToken, bucketId, folderId);
        setFolders(res.folders);
        setFiles(res.files);
        setBreadcrumbs(res.breadcrumbs);
      } catch (err) {
        if (!handleSessionExpired(err)) {
          setStatusBanner({
            type: 'error',
            message: err instanceof Error ? err.message : 'Gagal memuat isi direktori.',
          });
        }
      } finally {
        setLoadingDir(false);
      }
    },
    [handleSessionExpired],
  );

  useEffect(() => {
    if (token) {
      void loadBuckets(token);
    }
  }, [token, loadBuckets]);

  useEffect(() => {
    if (token && selectedBucketId) {
      void loadDirectory(token, selectedBucketId, currentFolderId);
    }
  }, [token, selectedBucketId, currentFolderId, loadDirectory]);

  const executeSearch = useCallback(
    async (authToken: string, query: string, scope: 'current' | 'all') => {
      const trimmed = query.trim();
      if (!trimmed) {
        setSearchResults([]);
        return;
      }
      setIsSearching(true);
      try {
        const res = await apiClient.searchFiles(
          authToken,
          trimmed,
          scope,
          selectedBucketId,
          currentFolderId,
        );
        setSearchResults(res.results);
      } catch (err) {
        if (!handleSessionExpired(err)) {
          setStatusBanner({
            type: 'error',
            message: err instanceof Error ? err.message : 'Gagal mencari dokumen.',
          });
        }
      } finally {
        setIsSearching(false);
      }
    },
    [selectedBucketId, currentFolderId, handleSessionExpired],
  );

  useEffect(() => {
    if (!token) return;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void executeSearch(token, trimmed, searchScope);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [token, searchQuery, searchScope, executeSearch]);

  function handleLoginSuccess(newToken: string, newUser: AuthUser) {
    setToken(newToken);
    setUser(newUser);
    setSelectedBucketId('');
    setCurrentFolderId(null);
    setSearchQuery('');
    setStatusBanner(null);
    setActiveSection('storage');
  }

  async function handleLogout() {
    if (token) {
      try {
        await apiClient.logout(token);
      } catch {
        // Ignore logout network error
      }
    }
    setToken(null);
    setUser(null);
    setBuckets([]);
    setSelectedBucketId('');
    setCurrentFolderId(null);
    setSearchQuery('');
    setStatusBanner(null);
  }

  function handleSelectBucket(bucketId: string) {
    setActiveSection('storage');
    setSelectedBucketId(bucketId);
    setCurrentFolderId(null);
    setSearchQuery('');
    setStatusBanner(null);
  }

  async function handleCreateBucket(name: string, description: string) {
    if (!token) return;
    const res = await apiClient.createBucket(token, name, description);
    await loadBuckets(token, res.bucket.id);
    setCurrentFolderId(null);
    setActiveSection('storage');
    setStatusBanner({
      type: 'success',
      message: `Bucket "${res.bucket.name}" berhasil dibuat.`,
    });
  }

  async function handleCreateFolder(name: string) {
    if (!token || !selectedBucketId) return;
    await apiClient.createFolder(token, selectedBucketId, currentFolderId, name);
    await Promise.all([
      loadBuckets(token, selectedBucketId),
      loadDirectory(token, selectedBucketId, currentFolderId),
    ]);
    setStatusBanner({
      type: 'success',
      message: `Folder "${name}" berhasil dibuat.`,
    });
  }

  async function handleUploadFiles(selectedFiles: File[]) {
    if (!token || !selectedBucketId) return;
    setUploading(true);
    try {
      const res = await apiClient.uploadFiles(
        token,
        selectedBucketId,
        currentFolderId,
        selectedFiles,
      );
      await Promise.all([
        loadBuckets(token, selectedBucketId),
        loadDirectory(token, selectedBucketId, currentFolderId),
      ]);
      setStatusBanner({
        type: 'success',
        message: `${res.files.length} dokumen berhasil diunggah ke penyimpanan.`,
      });
    } catch (err) {
      if (!handleSessionExpired(err)) {
        setStatusBanner({
          type: 'error',
          message: err instanceof Error ? err.message : 'Gagal mengunggah dokumen.',
        });
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleConfirmDelete() {
    if (!token || !deleteTarget) return;
    try {
      if (deleteTarget.kind === 'bucket') {
        await apiClient.deleteBucket(token, deleteTarget.id);
        const remaining = buckets.filter((b) => b.id !== deleteTarget.id);
        setCurrentFolderId(null);
        await loadBuckets(token, remaining[0]?.id || '');
        setStatusBanner({
          type: 'success',
          message: `Bucket "${deleteTarget.name}" berhasil dihapus.`,
        });
      } else if (deleteTarget.kind === 'folder') {
        await apiClient.deleteFolder(token, deleteTarget.id);
        await Promise.all([
          loadBuckets(token, selectedBucketId),
          loadDirectory(token, selectedBucketId, currentFolderId),
        ]);
        setStatusBanner({
          type: 'success',
          message: `Folder "${deleteTarget.name}" berhasil dihapus.`,
        });
      } else {
        await apiClient.deleteFile(token, deleteTarget.id);
        await Promise.all([
          loadBuckets(token, selectedBucketId),
          loadDirectory(token, selectedBucketId, currentFolderId),
        ]);
        if (searchQuery.trim()) {
          await executeSearch(token, searchQuery, searchScope);
        }
        setStatusBanner({
          type: 'success',
          message: `Dokumen "${deleteTarget.name}" berhasil dihapus.`,
        });
      }
    } catch (err) {
      if (!handleSessionExpired(err)) {
        setStatusBanner({
          type: 'error',
          message: err instanceof Error ? err.message : 'Gagal menghapus item.',
        });
      }
    }
  }

  async function handleDownloadFile(file: FileItem) {
    if (!token) return;
    try {
      const blob = await apiClient.fetchFileBlob(token, file.id, 'download');
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = file.originalName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      if (!handleSessionExpired(err)) {
        setStatusBanner({
          type: 'error',
          message: err instanceof Error ? err.message : 'Gagal mengunduh dokumen.',
        });
      }
    }
  }

  function handleJumpToFileLocation(file: FileItem) {
    setActiveSection('storage');
    setSelectedBucketId(file.bucketId);
    setCurrentFolderId(file.folderId);
    setSearchQuery('');
  }

  if (!token || !user) {
    return (
      <div className="pro-shell">
        <LoginScreen onLoginSuccess={handleLoginSuccess} />
      </div>
    );
  }

  const activeBucket = buckets.find((b) => b.id === selectedBucketId) || null;
  const locationLabel = activeBucket
    ? [activeBucket.name, ...breadcrumbs.map((b) => b.name)].join(' / ')
    : '';

  return (
    <div
      onDragEnter={() => setIsDraggingFile(true)}
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDraggingFile) setIsDraggingFile(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) {
          setIsDraggingFile(false);
        }
      }}
      onDrop={() => setIsDraggingFile(false)}
      className={`pro-shell min-h-screen flex flex-col bg-slate-50 text-slate-900 ${
        isDraggingFile ? 'is-dragging-file' : ''
      }`}
    >
      <TopBar
        user={user}
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col md:flex-row min-h-0">
        <Sidebar
          buckets={buckets}
          selectedBucketId={selectedBucketId}
          summary={summary}
          isAdmin={isAdmin}
          onSelectBucket={handleSelectBucket}
          onOpenCreateBucket={() => setIsCreateBucketOpen(true)}
        />

        <WorkspacePanel
          activeSection={activeSection}
          isAdmin={isAdmin}
          buckets={buckets}
          activeBucket={activeBucket}
          breadcrumbs={breadcrumbs}
          folders={folders}
          files={files}
          loadingDir={loadingDir}
          uploading={uploading}
          searchQuery={searchQuery}
          searchScope={searchScope}
          searchResults={searchResults}
          isSearching={isSearching}
          statusBanner={
            statusBanner
              ? {
                  ...statusBanner,
                  message: statusBanner.message,
                }
              : null
          }
          onDismissBanner={() => setStatusBanner(null)}
          onSelectBucket={handleSelectBucket}
          onNavigateFolder={(folderId) => {
            setCurrentFolderId(folderId);
            setSearchQuery('');
          }}
          onSearchChange={setSearchQuery}
          onSearchScopeChange={setSearchScope}
          onSearchSubmit={() => {
            if (token) void executeSearch(token, searchQuery, searchScope);
          }}
          onOpenCreateFolder={() => setIsCreateFolderOpen(true)}
          onOpenDeleteBucket={(bucket) =>
            setDeleteTarget({ kind: 'bucket', id: bucket.id, name: bucket.name })
          }
          onOpenDeleteFolder={(folder) =>
            setDeleteTarget({ kind: 'folder', id: folder.id, name: folder.name })
          }
          onOpenDeleteFile={(file) =>
            setDeleteTarget({ kind: 'file', id: file.id, name: file.originalName })
          }
          onUploadFiles={handleUploadFiles}
          onValidationError={(message) =>
            setStatusBanner({ type: 'error', message })
          }
          onPreviewFile={setPreviewFile}
          onDownloadFile={handleDownloadFile}
          onJumpToFileLocation={handleJumpToFileLocation}
        />
      </div>

      <CreateBucketModal
        isOpen={isCreateBucketOpen}
        onClose={() => setIsCreateBucketOpen(false)}
        onCreate={handleCreateBucket}
      />

      <CreateFolderModal
        isOpen={isCreateFolderOpen}
        locationLabel={locationLabel}
        onClose={() => setIsCreateFolderOpen(false)}
        onCreate={handleCreateFolder}
      />

      <ConfirmDeleteModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <FilePreviewModal
        file={previewFile}
        token={token}
        onClose={() => setPreviewFile(null)}
        onDownload={handleDownloadFile}
      />
    </div>
  );
}