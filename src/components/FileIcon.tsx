import { FileSpreadsheet, FileText, Image as ImageIcon, File as GenericFileIcon } from 'lucide-react';

interface FileIconProps {
  extension: string;
  className?: string;
}

export function FileIcon({ extension, className = 'h-4 w-4' }: FileIconProps) {
  const ext = extension.toLowerCase();

  if (ext === '.pdf') {
    return <FileText className={`${className} text-rose-600 shrink-0`} aria-hidden="true" />;
  }
  if (ext === '.docx') {
    return <FileText className={`${className} text-sky-600 shrink-0`} aria-hidden="true" />;
  }
  if (ext === '.xlsx') {
    return (
      <FileSpreadsheet className={`${className} text-emerald-700 shrink-0`} aria-hidden="true" />
    );
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    return <ImageIcon className={`${className} text-amber-600 shrink-0`} aria-hidden="true" />;
  }
  return <GenericFileIcon className={`${className} text-slate-500 shrink-0`} aria-hidden="true" />;
}

export function getExtensionLabel(extension: string): string {
  return extension.replace(/^\./, '').toUpperCase() || 'FILE';
}
