import { useRef, useState, type DragEvent } from 'react';
import {
  ChevronRight,
  Download,
  Eye,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Layers,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { formatBytes, formatDateTime } from '../api/client';
import type {
  BreadcrumbItem,
  BucketItem,
  FileItem,
  FolderItem,
} from '../types';
import { FileIcon, getExtensionLabel } from './FileIcon';

const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.xlsx', '.jpg', '.jpeg'];

interface WorkspacePanelProps {
  activeSection: 'storage' | 'buckets';
  isAdmin: boolean;
  buckets: BucketItem[];
  activeBucket: BucketItem | null;
  breadcrumbs: BreadcrumbItem[];
  folders: FolderItem[];
  files: FileItem[];
  loadingDir: boolean;
  uploading: boolean;
  searchQuery: string;
  searchScope: 'current' | 'all';
  searchResults: FileItem[];
  isSearching: boolean;
  statusBanner: { type: 'success' | 'error'; message: string } | null;
  onDismissBanner: () => void;
  onSelectBucket: (bucketId: string) => void;
  onNavigateFolder: (folderId: string | null) => void;
  onSearchChange: (q: string) => void;
  onSearchScopeChange: (scope: 'current' | 'all') => void;
  onSearchSubmit: () => void;
  onOpenCreateFolder: () => void;
  onOpenDeleteBucket: (bucket: BucketItem) => void;
  onOpenDeleteFolder: (folder: FolderItem) => void;
  onOpenDeleteFile: (file: FileItem) => void;
  onUploadFiles: (files: File[]) => Promise<void>;
  onValidationError: (message: string) => void;
  onPreviewFile: (file: FileItem) => void;
  onDownloadFile: (file: FileItem) => void;
  onJumpToFileLocation: (file: FileItem) => void;
}

export function WorkspacePanel({
  activeSection,
  isAdmin,
  buckets,
  activeBucket,
  breadcrumbs,
  folders,
  files,
  loadingDir,
  uploading,
  searchQuery,
  searchScope,
  searchResults,
  isSearching,
  statusBanner,
  onDismissBanner,
  onSelectBucket,
  onNavigateFolder,
  onSearchChange,
  onSearchScopeChange,
  onSearchSubmit,
  onOpenCreateFolder,
  onOpenDeleteBucket,
  onOpenDeleteFolder,
  onOpenDeleteFile,
  onUploadFiles,
  onValidationError,
  onPreviewFile,
  onDownloadFile,
  onJumpToFileLocation,
}: WorkspacePanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const currentPathLabel = activeBucket
    ? [activeBucket.name, ...breadcrumbs.map((b) => b.name)].join('/') + '/'
    : '';

  function validateAndUpload(rawList: FileList | null) {
    if (!rawList || rawList.length === 0 || !isAdmin) return;
    const validFiles: File[] = [];
    const rejectedNames: string[] = [];

    for (const file of Array.from(rawList)) {
      const lower = file.name.toLowerCase();
      const isAllowed = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
      if (isAllowed) {
        validFiles.push(file);
      } else {
        rejectedNames.push(file.name);
      }
    }

    if (rejectedNames.length > 0) {
      onValidationError(
        `Format file tidak didukung (${rejectedNames.join(', ')}). Hanya .pdf, .docx, .xlsx, .jpg, dan .jpeg yang diizinkan.`,
      );
    }

    if (validFiles.length > 0) {
      void onUploadFiles(validFiles);
    }
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    if (!isAdmin) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(true);
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    if (!isAdmin) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    if (!isAdmin) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    validateAndUpload(e.dataTransfer.files);
  }

  if (activeSection === 'buckets') {
    const totalAllBytes = buckets.reduce((acc, b) => acc + (b.totalBytes || 0), 0);
    const totalAllFiles = buckets.reduce((acc, b) => acc + (b.fileCount || 0), 0);
    const totalAllFolders = buckets.reduce((acc, b) => acc + (b.folderCount || 0), 0);

    return (
      <main className="flex-1 overflow-y-auto p-6">
        <div className="max-w-6xl mx-auto space-y-6 pro-shell">
          <div className="pro-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-white via-white to-teal-50/50">
            <div>
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-800 border border-teal-200/80 mb-1.5">
                <Layers className="h-3 w-3" aria-hidden="true" />
                <span>Console Overview</span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Ringkasan Bucket Storage Institusi
              </h1>
              <p className="text-sm text-slate-500 mt-0.5">
                Pantau seluruh bucket penyimpanan cloud beserta jumlah folder, dokumen, dan kapasitas terpakai.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="pro-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total Bucket</span>
                <HardDrive className="h-4 w-4 text-teal-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {buckets.length}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Ruang penyimpanan aktif</p>
            </div>

            <div className="pro-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total Folder</span>
                <Folder className="h-4 w-4 text-sky-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {totalAllFolders}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Struktur direktori akademik</p>
            </div>

            <div className="pro-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total Dokumen</span>
                <FileText className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {totalAllFiles}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Berkas terindeks di cloud</p>
            </div>

            <div className="pro-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Kapasitas Terpakai</span>
                <span className="w-2 h-2 rounded-full bg-teal-500 pro-role-pulse" />
              </div>
              <p className="mt-2 text-2xl font-bold text-teal-800 font-mono tabular-nums">
                {formatBytes(totalAllBytes)}
              </p>
              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div className="pro-shimmer h-full w-3/5 rounded-full" />
              </div>
            </div>
          </div>

          <div className="pro-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/90 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Nama Bucket</th>
                    <th className="py-3.5 px-4">Fungsi / Deskripsi</th>
                    <th className="py-3.5 px-4 text-right">Folder</th>
                    <th className="py-3.5 px-4 text-right">Dokumen</th>
                    <th className="py-3.5 px-4 text-right">Kapasitas</th>
                    <th className="py-3.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {buckets.map((bucket) => (
                    <tr
                      key={bucket.id}
                      className="hover:bg-teal-50/35 transition-all duration-150 group"
                    >
                      <td className="py-3.5 px-4 font-mono font-semibold text-teal-800">
                        <span className="inline-flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-teal-500/80 group-hover:scale-125 transition-transform" />
                          {bucket.name}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{bucket.description}</td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {bucket.folderCount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {bucket.fileCount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-800">
                        {formatBytes(bucket.totalBytes)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectBucket(bucket.id)}
                            className="px-3 py-1.5 text-xs font-semibold text-teal-800 border border-teal-200/90 bg-teal-50/80 hover:bg-teal-600 hover:text-white hover:border-teal-600 rounded-xl transition-all duration-150 cursor-pointer whitespace-nowrap shadow-2xs"
                          >
                            Buka Bucket
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => onOpenDeleteBucket(bucket)}
                              className="px-3 py-1.5 text-xs font-semibold text-rose-600 bg-white border border-rose-200 hover:bg-rose-600 hover:text-white hover:border-rose-600 rounded-xl transition-all duration-150 cursor-pointer whitespace-nowrap"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!activeBucket) {
    return (
      <main className="flex-1 flex items-center justify-center p-8">
        <div className="pro-card rounded-2xl p-8 text-center max-w-sm">
          <p className="text-sm font-semibold text-slate-800">Belum ada bucket tersedia</p>
          <p className="mt-1 text-xs text-slate-500">
            {isAdmin
              ? 'Klik tombol "Buat bucket" di sidebar kiri untuk membuat bucket penyimpanan baru.'
              : 'Hubungi Administrator untuk membuat bucket penyimpanan.'}
          </p>
        </div>
      </main>
    );
  }

  const isSearchMode = searchQuery.trim().length > 0;

  return (
    <main className="flex-1 overflow-y-auto flex flex-col bg-transparent pro-shell">
      {/* Toolbar & Breadcrumb */}
      <div className="pro-glass border-b border-slate-200/80 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-20">
        <div className="min-w-0">
          <nav aria-label="Navigasi folder" className="flex items-center flex-wrap gap-1 text-sm">
            <button
              type="button"
              onClick={() => onNavigateFolder(null)}
              className={`font-semibold px-2 py-0.5 rounded-lg transition-all cursor-pointer ${
                breadcrumbs.length === 0
                  ? 'text-teal-800 bg-teal-50/90 ring-1 ring-teal-500/20'
                  : 'text-slate-600 hover:text-teal-800 hover:bg-slate-100'
              }`}
            >
              {activeBucket.name}
            </button>

            {breadcrumbs.map((crumb, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <span key={crumb.id} className="inline-flex items-center gap-1">
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => onNavigateFolder(crumb.id)}
                    className={`px-2 py-0.5 rounded-lg transition-all cursor-pointer ${
                      isLast
                        ? 'font-semibold text-teal-800 bg-teal-50/90 ring-1 ring-teal-500/20'
                        : 'font-medium text-slate-600 hover:text-teal-800 hover:bg-slate-100'
                    }`}
                  >
                    {crumb.name}
                  </button>
                </span>
              );
            })}
          </nav>
          <p className="text-xs text-slate-500 mt-1 truncate">{activeBucket.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit();
            }}
            className="flex items-center gap-2"
          >
            <div className="relative">
              <Search
                className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari nama..."
                aria-label="Cari nama dokumen"
                className="w-48 sm:w-56 pl-8 pr-7 py-1.5 text-sm border border-slate-200/90 rounded-xl bg-white/90 text-slate-900 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Bersihkan pencarian"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center p-0.5 bg-slate-100/90 border border-slate-200/80 rounded-xl">
              <button
                type="button"
                onClick={() => onSearchScopeChange('current')}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  searchScope === 'current'
                    ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lokasi ini
              </button>
              <button
                type="button"
                onClick={() => onSearchScopeChange('all')}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  searchScope === 'all'
                    ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua bucket
              </button>
            </div>
          </form>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={onOpenCreateFolder}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200/90 rounded-xl hover:bg-slate-50 hover:border-slate-300 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
              >
                <FolderPlus className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                <span>Folder baru</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.xlsx,.jpg,.jpeg"
                onChange={(e) => {
                  validateAndUpload(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-800 hover:to-teal-700 disabled:opacity-60 rounded-xl shadow-sm shadow-teal-700/20 hover:shadow-md active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{uploading ? 'Mengunggah...' : 'Unggah file'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenDeleteBucket(activeBucket)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 bg-white border border-rose-200/90 hover:bg-rose-50 hover:border-rose-300 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hapus bucket</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Content Body */}
      <div className="p-6 space-y-5 flex-1 max-w-7xl w-full mx-auto">
        {/* Quick Metrics Strip */}
        {!isSearchMode && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="pro-card rounded-2xl px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Bucket Aktif
                </p>
                <p className="text-sm font-mono font-bold text-slate-800 mt-0.5 truncate">
                  {activeBucket.name}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-teal-50 text-teal-800 border border-teal-200/70">
                {formatBytes(activeBucket.totalBytes)}
              </span>
            </div>

            <div className="pro-card rounded-2xl px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Subfolder di Lokasi
                </p>
                <p className="text-lg font-mono font-bold text-slate-800 tabular-nums">
                  {folders.length}
                </p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
                <Folder className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>

            <div className="pro-card rounded-2xl px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Dokumen di Lokasi
                </p>
                <p className="text-lg font-mono font-bold text-slate-800 tabular-nums">
                  {files.length}
                </p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <FileText className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
          </div>
        )}

        {statusBanner && (
          <div
            role="status"
            className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-4 shadow-2xs pro-shell ${
              statusBanner.type === 'error'
                ? 'bg-rose-50/95 border-rose-200 text-rose-700'
                : 'bg-teal-50/95 border-teal-200 text-teal-800'
            }`}
          >
            <span>{statusBanner.message}</span>
            <button
              type="button"
              onClick={onDismissBanner}
              className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {isAdmin && !isSearchMode && (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`pro-dropzone border-2 border-dashed rounded-2xl px-6 py-5 text-center cursor-pointer ${
              isDraggingOver
                ? 'border-teal-600 bg-teal-50/80 scale-[1.01] shadow-md'
                : 'border-slate-300/90'
            }`}
          >
            <div className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-teal-50 text-teal-700 mb-1.5 border border-teal-200/60">
              <Upload className="h-4 w-4" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-700">
              {uploading ? (
                'Sedang mengunggah berkas ke penyimpanan...'
              ) : (
                <>
                  Seret file ke sini atau klik untuk mengunggah ke{' '}
                  <span className="font-mono font-bold text-teal-800">
                    {currentPathLabel}
                  </span>
                </>
              )}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Format yang diizinkan: .pdf, .docx, .xlsx, .jpg, .jpeg (maks. 25 MB per file)
            </p>
          </div>
        )}

        {isSearchMode ? (
          <section className="pro-card rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3 bg-slate-50/80">
              <div className="text-xs text-slate-600">
                Hasil pencarian untuk{' '}
                <span className="font-semibold text-slate-900">"{searchQuery.trim()}"</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums font-bold text-teal-800">
                  {searchResults.length}
                </span>{' '}
                dokumen ditemukan
                <span aria-hidden="true"> · </span>
                <span>
                  Cakupan:{' '}
                  {searchScope === 'all' ? 'Semua Bucket (Global)' : currentPathLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="text-xs font-semibold text-teal-800 hover:underline cursor-pointer"
              >
                Kembali ke isi folder
              </button>
            </div>

            {isSearching ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Mencari dokumen...
              </div>
            ) : searchResults.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Tidak ada dokumen yang cocok dengan kata kunci "{searchQuery.trim()}".
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Coba gunakan kata kunci lain atau ubah cakupan pencarian ke "Semua bucket".
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Nama Dokumen</th>
                      <th className="py-3 px-4">Lokasi Bucket / Folder</th>
                      <th className="py-3 px-4 text-right">Ukuran</th>
                      <th className="py-3 px-4">Tanggal Unggah</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {searchResults.map((file) => (
                      <tr
                        key={file.id}
                        className="hover:bg-teal-50/35 transition-colors duration-150"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileIcon extension={file.extension} />
                            <span className="font-medium text-slate-900 truncate max-w-xs">
                              {file.originalName}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => onJumpToFileLocation(file)}
                            className="font-mono text-xs text-teal-800 hover:underline text-left cursor-pointer"
                          >
                            {file.displayPath}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600">
                          {formatBytes(file.size)}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                          {formatDateTime(file.uploadedAt)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onPreviewFile(file)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              title="Pratinjau dokumen"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Pratinjau</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDownloadFile(file)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-teal-800 border border-teal-200 bg-teal-50/80 hover:bg-teal-600 hover:text-white rounded-lg transition-colors cursor-pointer"
                              title="Unduh dokumen"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Unduh</span>
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => onOpenDeleteFile(file)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-rose-600 bg-white border border-rose-200 hover:bg-rose-600 hover:text-white rounded-lg transition-colors cursor-pointer"
                                title="Hapus dokumen"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
          <section className="pro-card rounded-2xl overflow-hidden">
            {loadingDir ? (
              <div className="p-6 space-y-3">
                <div className="h-10 bg-slate-100 rounded-xl animate-pulse" />
                <div className="h-10 bg-slate-100 rounded-xl animate-pulse" />
                <div className="h-10 bg-slate-100 rounded-xl animate-pulse" />
              </div>
            ) : folders.length === 0 && files.length === 0 ? (
              <div className="py-16 px-6 text-center">
                <p className="text-sm font-medium text-slate-600">
                  {isAdmin
                    ? 'Folder ini kosong. Unggah file atau buat folder baru.'
                    : 'Folder ini kosong. Belum ada dokumen yang tersedia di lokasi ini.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200/80">
                {folders.length > 0 && (
                  <div className="p-5">
                    <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                      Folder ({folders.length})
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {folders.map((folder) => (
                        <div
                          key={folder.id}
                          className="group flex items-center justify-between gap-2 px-4 py-3 rounded-xl border border-slate-200/90 bg-white hover:border-teal-400 hover:bg-teal-50/35 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200"
                        >
                          <button
                            type="button"
                            onClick={() => onNavigateFolder(folder.id)}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                              <Folder className="h-4 w-4" aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-slate-800 group-hover:text-teal-900 truncate transition-colors">
                                {folder.name}
                              </div>
                              <div className="text-xs text-slate-400 tabular-nums">
                                {folder.fileCount ?? 0} file
                                {(folder.subFolderCount ?? 0) > 0
                                  ? ` · ${folder.subFolderCount} subfolder`
                                  : ''}
                              </div>
                            </div>
                          </button>

                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => onOpenDeleteFolder(folder)}
                              title={`Hapus folder ${folder.name}`}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg opacity-70 group-hover:opacity-100 transition-all cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {files.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          <th className="py-3 px-4">Nama Dokumen</th>
                          <th className="py-3 px-4">Tipe</th>
                          <th className="py-3 px-4 text-right">Ukuran</th>
                          <th className="py-3 px-4">Tanggal Unggah</th>
                          <th className="py-3 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {files.map((file) => (
                          <tr
                            key={file.id}
                            className="hover:bg-teal-50/35 transition-colors duration-150 group"
                          >
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <FileIcon extension={file.extension} />
                                <span className="font-medium text-slate-900 truncate max-w-md group-hover:text-teal-950 transition-colors">
                                  {file.originalName}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono text-[11px] font-medium">
                                {getExtensionLabel(file.extension)}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600">
                              {formatBytes(file.size)}
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                              {formatDateTime(file.uploadedAt)}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onPreviewFile(file)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Pratinjau</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDownloadFile(file)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-teal-800 border border-teal-200 bg-teal-50/80 hover:bg-teal-600 hover:text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Unduh</span>
                                </button>
                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenDeleteFile(file)}
                                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-rose-600 bg-white border border-rose-200 hover:bg-rose-600 hover:text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                                    title="Hapus file"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Hapus</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}