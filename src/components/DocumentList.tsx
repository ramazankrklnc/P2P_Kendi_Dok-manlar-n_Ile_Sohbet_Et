import { FileText, File, Trash2, Clock, Layers } from 'lucide-react';
import { Document } from '../types';

interface DocumentListProps {
  documents: Document[];
  onDelete?: (documentId: string) => void | Promise<void>;
}

export function DocumentList({ documents, onDelete }: DocumentListProps) {
  const getFileIcon = (fileType: string) => {
    if (fileType === 'pdf') return <FileText className="w-5 h-5 text-red-500" />;
    if (fileType === 'doc' || fileType === 'docx') return <File className="w-5 h-5 text-blue-500" />;
    return <FileText className="w-5 h-5 text-gray-500" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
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
          <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full flex items-center gap-1">
            <span className="animate-pulse">●</span>
            İşleniyor
          </span>
        );
      case 'ready':
        return (
          <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
            Hazır
          </span>
        );
      case 'error':
        return (
          <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
            Hata
          </span>
        );
      default:
        return null;
    }
  };

  if (documents.length === 0) {
    return (
      <div className="text-center py-12 bg-gray-50 dark:bg-gray-900/50 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700">
        <FileText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-500 dark:text-gray-400">Henüz doküman yüklenmedi</p>
        <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Doküman yükleyerek başlayın</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
        <h3 className="font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
          <Layers className="w-5 h-5" />
          Yüklenen Dokümanlar ({documents.length})
        </h3>
      </div>
      
      <div className="divide-y divide-gray-200 dark:divide-gray-700">
        {documents.map((doc) => (
          <div key={doc.id} className="px-4 py-4 hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-colors">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 flex-1">
                {getFileIcon(doc.fileType)}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-medium text-gray-800 dark:text-gray-200 truncate">
                      {doc.filename}
                    </h4>
                    {getStatusBadge(doc.status)}
                  </div>
                  
                  <div className="flex items-center gap-4 mt-2 text-sm text-gray-500 dark:text-gray-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {formatTime(doc.uploadedAt)}
                    </span>
                    <span>{formatFileSize(doc.fileSize)}</span>
                    <span className="flex items-center gap-1">
                      <Layers className="w-4 h-4 text-indigo-500" />
                      {doc.chunkCount} chunk
                    </span>
                  </div>
                </div>
              </div>
              
              {onDelete && doc.status === 'ready' && (
                <button
                  onClick={() => onDelete(doc.id)}
                  className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors group"
                  title="Dokümanı sil"
                >
                  <Trash2 className="w-4 h-4 text-gray-400 group-hover:text-red-500" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}