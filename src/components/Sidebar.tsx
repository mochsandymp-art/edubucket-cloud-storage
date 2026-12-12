import type { BucketItem, StorageSummary } from '../types';

interface SidebarProps {
  buckets: BucketItem[];
  selectedBucketId: string;
  summary: StorageSummary;
  isAdmin: boolean;
  onSelectBucket: (bucketId: string) => void;
  onOpenCreateBucket: () => void;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 100 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export function Sidebar({
  buckets,
  selectedBucketId,
  summary,
  isAdmin,
  onSelectBucket,
  onOpenCreateBucket,
}: SidebarProps) {
  return (
    <aside className="w-full md:w-72 shrink-0 border-b md:border-b-0 md:border-r border-slate-200/80 bg-white/90 backdrop-blur-xs flex flex-col justify-between">
      <div className="p-4 space-y-4">
        {isAdmin && (
          <button
            type="button"
            onClick={onOpenCreateBucket}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-teal-700 to-teal-600 hover:from-teal-800 hover:to-teal-700 text-white text-sm font-semibold shadow-md shadow-teal-700/20 hover:shadow-lg hover:shadow-teal-700/25 active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer"
          >
            <span className="text-base leading-none">+</span>
            <span>Buat bucket</span>
          </button>
        )}

        <div>
          <div className="px-2 pb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Daftar Bucket ({buckets.length})
            </span>
          </div>

          <div className="space-y-1">
            {buckets.map((bucket) => {
              const isSelected = bucket.id === selectedBucketId;
              const itemCount = bucket.fileCount ?? 0;

              return (
                <button
                  key={bucket.id}
                  type="button"
                  onClick={() => onSelectBucket(bucket.id)}
                  title={bucket.description || bucket.name}
                  className={`w-full px-3 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 transition-all duration-200 cursor-pointer group ${
                    isSelected
                      ? 'bg-gradient-to-r from-teal-50 to-cyan-50/60 text-teal-900 font-semibold ring-1 ring-teal-500/25 shadow-2xs translate-x-1'
                      : 'text-slate-700 hover:bg-slate-100/80 hover:translate-x-1'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 transition-transform duration-200 ${
                        isSelected
                          ? 'bg-teal-600 scale-110'
                          : 'bg-slate-300 group-hover:bg-teal-500'
                      }`}
                    />
                    <span className="truncate text-sm font-mono">
                      {bucket.name}
                    </span>
                  </div>

                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium tabular-nums ${
                      isSelected
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200/80'
                    }`}
                  >
                    {itemCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Storage Summary Footer */}
      <div className="p-4 border-t border-slate-200/70 bg-slate-50/70">
        <div className="rounded-xl p-3 bg-white border border-slate-200/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Total terpakai</span>
            <span className="font-bold text-slate-800 tabular-nums">
              {formatBytes(summary.totalBytes)}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div className="pro-shimmer h-full w-2/5 rounded-full" />
          </div>
          <p className="text-[11px] text-slate-400">
            {summary.bucketCount || buckets.length} bucket aktif &bull;{' '}
            {summary.totalFiles ?? 0} dokumen
          </p>
        </div>
      </div>
    </aside>
  );
}