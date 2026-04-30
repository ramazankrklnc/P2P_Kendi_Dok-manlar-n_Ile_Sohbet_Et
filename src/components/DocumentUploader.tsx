import { useState, useRef } from 'react';
import { Upload, FileText, File, X, Loader2 } from 'lucide-react';

interface DocumentUploaderProps {
  onUpload: (files: File[]) => Promise<void>;
  isUploading: boolean;
}

export function DocumentUploader({ onUpload, isUploading }: DocumentUploaderProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = Array.from(e.dataTransfer.files);
    const validFiles = files.filter((file) => isValidFileType(file));

    setSelectedFiles((prev) => [...prev, ...validFiles]);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();

    const files = Array.from(e.target.files || []);
    const validFiles = files.filter((file) => isValidFileType(file));

    setSelectedFiles((prev) => [...prev, ...validFiles]);
  };

  const isValidFileType = (file: File) => {
    const validExtensions = ['.txt', '.pdf', '.doc', '.docx'];

    return validExtensions.some((ext) => file.name.toLowerCase().endsWith(ext));
  };

  const getFileIcon = (file: File) => {
    if (file.name.endsWith('.pdf')) {
      return <FileText className="h-5 w-5 text-red-500" />;
    }

    if (file.name.endsWith('.doc') || file.name.endsWith('.docx')) {
      return <File className="h-5 w-5 text-blue-500" />;
    }

    return <FileText className="h-5 w-5 text-slate-400" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;

    await onUpload(selectedFiles);

    setSelectedFiles([]);

    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <div className="w-full">
      <div
        className={`group relative overflow-hidden rounded-3xl border-2 border-dashed bg-white p-10 text-center shadow-sm transition-all duration-300 cursor-pointer
        ${
          dragActive
            ? 'border-indigo-400 bg-indigo-50 shadow-lg shadow-indigo-100'
            : 'border-slate-200 hover:border-indigo-300 hover:shadow-md'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".txt,.pdf,.doc,.docx"
          onChange={handleChange}
          className="hidden"
        />

        <div className="flex flex-col items-center">
          <div
            className={`mb-5 flex h-20 w-20 items-center justify-center rounded-3xl transition-all duration-300
            ${
              dragActive
                ? 'bg-indigo-100 scale-105'
                : 'bg-slate-100 group-hover:bg-indigo-50'
            }`}
          >
            <Upload
              className={`h-10 w-10 transition-colors duration-300
              ${
                dragActive
                  ? 'text-indigo-600'
                  : 'text-slate-400 group-hover:text-indigo-500'
              }`}
            />
          </div>

          <h3 className="text-xl font-semibold text-slate-900">
            Dosyaları yükleyin
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
            Dosyaları buraya sürükleyip bırakın veya bilgisayarınızdan seçin.
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {['TXT', 'PDF', 'DOC', 'DOCX'].map((type) => (
              <span
                key={type}
                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600"
              >
                {type}
              </span>
            ))}
          </div>
        </div>
      </div>

      {selectedFiles.length > 0 && (
        <div className="mt-5 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
            <h3 className="font-semibold text-slate-900">
              Yüklenecek Dosyalar ({selectedFiles.length})
            </h3>
          </div>

          <div className="divide-y divide-slate-100">
            {selectedFiles.map((file, index) => (
              <div
                key={index}
                className="flex items-center justify-between px-5 py-4 transition-colors hover:bg-slate-50"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100">
                    {getFileIcon(file)}
                  </div>

                  <div>
                    <p className="font-medium text-slate-800">{file.name}</p>
                    <p className="text-sm text-slate-500">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(index);
                  }}
                  className="rounded-xl p-2 transition-colors hover:bg-red-50"
                >
                  <X className="h-5 w-5 text-red-500" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-4">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleUpload();
              }}
              disabled={isUploading}
              className="flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 font-medium text-white shadow-sm transition-all hover:bg-indigo-700 hover:shadow-md disabled:cursor-not-allowed disabled:bg-indigo-300"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  İşleniyor...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Dosyaları Yükle
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}