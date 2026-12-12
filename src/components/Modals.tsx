import { useEffect, useState, type FormEvent } from 'react';
import { Download, X } from 'lucide-react';
import { apiClient, formatBytes, formatDateTime } from '../api/client';
import type { FileItem } from '../types';
import { FileIcon, getExtensionLabel } from './FileIcon';

interface CreateBucketModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string, description: string) => Promise<void>;
}

export function CreateBucketModal({ isOpen, onClose, onCreate }: CreateBucketModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setDescription('');
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onCreate(name.trim().toLowerCase(), description.trim());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat bucket baru.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-bucket-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 id="create-bucket-title" className="text-base font-bold text-slate-900">
            Buat Bucket Baru
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="bucket-name-input" className="block text-sm font-medium text-slate-700 mb-1.5">
              Nama Bucket
            </label>
            <input
              id="bucket-name-input"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="misal: bucket-penelitian"
              className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
            />
            <p className="mt-1 text-xs text-slate-500">
              Gunakan huruf kecil, angka, atau tanda hubung (-), minimal 3 karakter.
            </p>
          </div>

          <div>
            <label htmlFor="bucket-desc-input" className="block text-sm font-medium text-slate-700 mb-1.5">
              Fungsi / Deskripsi Bucket
            </label>
            <input
              id="bucket-desc-input"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="misal: Penyimpanan dokumen penelitian dosen"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D645D] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Bucket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CreateFolderModalProps {
  isOpen: boolean;
  locationLabel: string;
  onClose: () => void;
  onCreate: (name: string) => Promise<void>;
}

export function CreateFolderModal({
  isOpen,
  locationLabel,
  onClose,
  onCreate,
}: CreateFolderModalProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onCreate(name.trim());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat folder baru.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-folder-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 id="create-folder-title" className="text-base font-bold text-slate-900">
            Buat Folder Baru
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="text-xs text-slate-500">
            Lokasi saat ini: <span className="font-mono text-slate-700">{locationLabel}</span>
          </div>

          <div>
            <label htmlFor="folder-name-input" className="block text-sm font-medium text-slate-700 mb-1.5">
              Nama Folder
            </label>
            <input
              id="folder-name-input"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="misal: Semester_Ganjil_2026"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D645D] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {submitting ? 'Membuat...' : 'Buat Folder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ConfirmDeleteModalProps {
  target: {
    kind: 'bucket' | 'folder' | 'file';
    id: string;
    name: string;
  } | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmDeleteModal({ target, onClose, onConfirm }: ConfirmDeleteModalProps) {
  const [submitting, setSubmitting] = useState(false);

  if (!target) return null;

  const titleMap = {
    bucket: 'Hapus Bucket',
    folder: 'Hapus Folder',
    file: 'Hapus Dokumen',
  };

  const descMap = {
    bucket: `Seluruh folder dan file di dalam bucket "${target.name}" akan dihapus permanen dari penyimpanan.`,
    folder: `Folder "${target.name}" beserta seluruh subfolder dan file di dalamnya akan dihapus permanen.`,
    file: `Dokumen "${target.name}" akan dihapus permanen dari bucket penyimpanan.`,
  };

  async function handleConfirm() {
    setSubmitting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 id="confirm-delete-title" className="text-base font-bold text-slate-900">
            {titleMap[target.kind]}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm text-slate-600 leading-relaxed">{descMap[target.kind]}</p>

          <div className="mt-6 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirm}
              className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {submitting ? 'Menghapus...' : 'Ya, Hapus Permanen'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface FilePreviewModalProps {
  file: FileItem | null;
  token: string;
  onClose: () => void;
  onDownload: (file: FileItem) => void;
}

export function FilePreviewModal({
  file,
  token,
  onClose,
  onDownload,
}: FilePreviewModalProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ext = file?.extension.toLowerCase() || '';
  const supportsInline = ext === '.pdf' || ext === '.jpg' || ext === '.jpeg';

  useEffect(() => {
    if (!file || !supportsInline) {
      setObjectUrl(null);
      setError(null);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;
    setLoading(true);
    setError(null);

    apiClient
      .fetchFileBlob(token, file.id, 'preview')
      .then((blob) => {
        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat pratinjau dokumen.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [file, token, supportsInline]);

  if (!file) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-file-title"
    >
      <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileIcon extension={file.extension} className="h-5 w-5" />
            <div className="min-w-0">
              <h3 id="preview-file-title" className="text-sm font-bold text-slate-900 truncate">
                {file.originalName}
              </h3>
              <p className="text-xs text-slate-500 tabular-nums">
                {getExtensionLabel(file.extension)} · {formatBytes(file.size)} · Diunggah{' '}
                {formatDateTime(file.uploadedAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onDownload(file)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D645D] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Tutup pratinjau"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-50 p-6 flex items-center justify-center min-h-[340px]">
          {supportsInline ? (
            loading ? (
              <div className="text-sm text-slate-500">Memuat pratinjau dokumen...</div>
            ) : error ? (
              <div className="text-sm text-rose-600">{error}</div>
            ) : objectUrl ? (
              ext === '.pdf' ? (
                <iframe
                  src={objectUrl}
                  title={file.originalName}
                  className="w-full h-[65vh] bg-white border border-slate-200 rounded-lg"
                />
              ) : (
                <img
                  src={objectUrl}
                  alt={file.originalName}
                  referrerPolicy="no-referrer"
                  className="max-h-[65vh] max-w-full object-contain rounded-lg border border-slate-200 bg-white"
                />
              )
            ) : null
          ) : (
            <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 text-center">
              <div className="mx-auto h-12 w-12 rounded-lg bg-slate-100 flex items-center justify-center">
                <FileIcon extension={file.extension} className="h-6 w-6" />
              </div>
              <h4 className="mt-4 text-sm font-bold text-slate-900 break-all">
                {file.originalName}
              </h4>
              <p className="mt-1.5 text-xs text-slate-500">
                Pratinjau langsung browser tidak tersedia untuk dokumen{' '}
                {getExtensionLabel(file.extension)}. Silakan unduh dokumen untuk membukanya secara lokal.
              </p>
              <dl className="mt-5 pt-4 border-t border-slate-100 text-left text-xs space-y-2">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Ukuran File</dt>
                  <dd className="font-mono tabular-nums text-slate-800">{formatBytes(file.size)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Diunggah Oleh</dt>
                  <dd className="font-mono text-slate-800">{file.uploadedBy}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Waktu Unggah</dt>
                  <dd className="font-mono tabular-nums text-slate-800">
                    {formatDateTime(file.uploadedAt)}
                  </dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => onDownload(file)}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#0D645D] rounded-lg cursor-pointer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Unduh Dokumen</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
