import { FileText, File, Trash2, Clock, Layers, UploadCloud } from 'lucide-react';
import { Document } from '../types';

interface DocumentListProps {
  documents: Document[];
  onDelete?: (documentId: string) => void | Promise<void>;
}

export function DocumentList({ documents, onDelete }: DocumentListProps) {
  const getFileIcon = (fileType: string) => {
    if (fileType === 'pdf') return <FileText className="h-5 w-5 text-red-500" />;
    if (fileType === 'doc' || fileType === 'docx') return <File className="h-5 w-5 text-blue-500" />;
    return <FileText className="h-5 w-5 text-slate-500" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Az önce';
    if (diffMins < 60) return `${diffMins} dakika önce`;

    const diffHours = Math.floor(diffMins / 60);

    if (diffHours < 24) return `${diffHours} saat önce`;

    return date.toLocaleDateString('tr-TR');
  };

  const getStatusBadge = (status: Document['status']) => {
    switch (status) {
      case 'processing':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 ring-1 ring-amber-200">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
            İşleniyor
          </span>
        );

      case 'ready':
        return (
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
            Hazır
          </span>
        );

      case 'error':
        return (
          <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 ring-1 ring-red-200">
            Hata
          </span>
        );

      default:
        return null;
    }
  };

  if (documents.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-50 ring-1 ring-slate-100">
          <UploadCloud className="h-8 w-8 text-slate-400" />
        </div>

        <h3 className="font-semibold text-slate-900">Henüz doküman yok</h3>

        <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-500">
          Yüklediğiniz dosyalar burada listelenecek. Başlamak için yukarıdan bir doküman seçin.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
        <h3 className="flex items-center gap-2 font-semibold text-slate-900">
          <Layers className="h-5 w-5 text-indigo-500" />
          Yüklenen Dokümanlar
        </h3>

        <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
          {documents.length} dosya
        </span>
      </div>

      <div className="divide-y divide-slate-100">
        {documents.map((doc) => (
          <div key={doc.id} className="px-5 py-4 transition-colors hover:bg-slate-50">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-50 ring-1 ring-slate-100">
                  {getFileIcon(doc.fileType)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="truncate font-semibold text-slate-800">{doc.filename}</h4>
                    {getStatusBadge(doc.status)}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      {formatTime(doc.uploadedAt)}
                    </span>

                    <span>{formatFileSize(doc.fileSize)}</span>

                    <span className="flex items-center gap-1">
                      <Layers className="h-4 w-4 text-indigo-500" />
                      {doc.chunkCount} chunk
                    </span>
                  </div>
                </div>
              </div>

              {onDelete && doc.status === 'ready' && (
                <button
                  onClick={() => onDelete(doc.id)}
                  className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
                  title="Dokümanı sil"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}