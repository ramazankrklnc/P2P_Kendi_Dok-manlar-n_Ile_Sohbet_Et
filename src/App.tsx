import { useEffect, useState } from 'react';
import { DocumentUploader } from './components/DocumentUploader';
import { DocumentList } from './components/DocumentList';
import { ChatInterface } from './components/ChatInterface';
import { Document } from './types';
import { api } from './services/api';
import { Layout, LayoutDashboard, FileText, Sparkles } from 'lucide-react';

function App() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [activeTab, setActiveTab] = useState<'upload' | 'chat'>('upload');
  const [isUploading, setIsUploading] = useState(false);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(true);
  const [backendConnected, setBackendConnected] = useState(false);
  const [appError, setAppError] = useState<string | null>(null);

  useEffect(() => {
    const loadDocuments = async () => {
      setIsLoadingDocuments(true);

      try {
        const existingDocuments = await api.getDocuments();

        setDocuments(existingDocuments);
        setBackendConnected(true);
        setAppError(null);

        if (existingDocuments.length > 0) {
          setActiveTab('chat');
        }
      } catch (error) {
        console.error('Document bootstrap error:', error);
        setBackendConnected(false);
        setAppError(
          error instanceof Error
            ? error.message
            : 'Backend ile bağlantı kurulamadı. Backend servisini başlatın.',
        );
      } finally {
        setIsLoadingDocuments(false);
      }
    };

    void loadDocuments();
  }, []);

  const handleUpload = async (files: File[]) => {
    setIsUploading(true);
    setAppError(null);

    try {
      await api.uploadDocuments(files);
      const updatedDocuments = await api.getDocuments();

      setDocuments(updatedDocuments);
      setBackendConnected(true);
      setActiveTab('chat');
    } catch (error) {
      console.error('Upload error:', error);
      setBackendConnected(false);
      setAppError(error instanceof Error ? error.message : 'Dosya yüklenirken bir hata oluştu');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSendMessage = async (message: string) => {
    try {
      const response = await api.chat({
        question: message,
        documentIds: documents.map((document) => document.id),
      });

      setBackendConnected(true);
      setAppError(null);

      return response;
    } catch (error) {
      setBackendConnected(false);
      setAppError(error instanceof Error ? error.message : 'Soru gönderilirken bir hata oluştu');
      throw error;
    }
  };

  const handleSummarize = async () => {
    try {
      const documentIds = documents.map((doc) => doc.id);
      const result = await api.summarize({ documentIds });

      setBackendConnected(true);
      setAppError(null);

      return result.summary;
    } catch (error) {
      setBackendConnected(false);
      setAppError(error instanceof Error ? error.message : 'Özet alınırken bir hata oluştu');
      throw error;
    }
  };

  const handleDeleteDocument = async (documentId: string) => {
    try {
      await api.deleteDocument(documentId);

      setDocuments((prev) => prev.filter((doc) => doc.id !== documentId));
      setBackendConnected(true);
      setAppError(null);
    } catch (error) {
      console.error('Delete error:', error);
      setBackendConnected(false);
      setAppError(error instanceof Error ? error.message : 'Doküman silinirken bir hata oluştu');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur-xl shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/20">
                <Sparkles className="h-6 w-6 text-white" />
              </div>

              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-950">
                  RAG Document Analyzer
                </h1>
                <p className="text-sm text-slate-500">
                  Yapay Zeka Destekli Doküman Analiz Sistemi
                </p>
              </div>
            </div>

            <span
              className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium sm:inline-flex ${
                backendConnected
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  backendConnected ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {backendConnected ? 'Backend bağlı' : 'Backend bekleniyor'}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {appError && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            Backend bağlantısı kurulamadı. Lütfen backend servisini başlatın.
          </div>
        )}

        <div className="mb-8 flex w-fit gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
          <button
            onClick={() => setActiveTab('upload')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
              activeTab === 'upload'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <LayoutDashboard className="h-5 w-5" />
            <span>Doküman Yükle</span>
          </button>

          <button
            onClick={() => setActiveTab('chat')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
              activeTab === 'chat'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Sparkles className="h-5 w-5" />
            <span>Chat & Analiz</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-1">
            {activeTab === 'upload' ? (
              <>
                <section>
                  <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-950">
                    <Layout className="h-5 w-5 text-indigo-500" />
                    Doküman Yükle
                  </h2>

                  <DocumentUploader onUpload={handleUpload} isUploading={isUploading} />
                </section>

                <section>
                  <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-950">
                    <FileText className="h-5 w-5 text-indigo-500" />
                    Yükleme Durumu
                  </h2>

                  {isLoadingDocuments && (
                    <p className="mb-3 text-sm text-slate-500">
                      Mevcut dokümanlar yükleniyor...
                    </p>
                  )}

                  <DocumentList documents={documents} onDelete={handleDeleteDocument} />
                </section>
              </>
            ) : (
              <section>
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-950">
                  <FileText className="h-5 w-5 text-indigo-500" />
                  Yüklenen Dokümanlar
                </h2>

                {isLoadingDocuments && (
                  <p className="mb-3 text-sm text-slate-500">
                    Mevcut dokümanlar yükleniyor...
                  </p>
                )}

                <DocumentList documents={documents} onDelete={handleDeleteDocument} />
              </section>
            )}

            <section className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
              <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-950">
                <Sparkles className="h-4 w-4 text-indigo-500" />
                RAG Pipeline
              </h3>

              <div className="space-y-2 text-sm text-slate-600">
                {[
                  'Doküman Metne Çevirme',
                  'Chunking (Parçalama)',
                  'Embedding Oluşturma',
                  'Vektör DB Kayıt',
                  'Retrieval & LLM Cevap',
                ].map((step, index) => (
                  <div key={step} className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-medium text-indigo-600">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="lg:col-span-2">
            <div className="h-[calc(100vh-12rem)] min-h-[600px]">
              <ChatInterface
                onSendMessage={handleSendMessage}
                onSummarize={handleSummarize}
                hasDocuments={documents.length > 0}
              />
            </div>
          </div>
        </div>
      </main>

      <footer className="mt-16 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div>
            <span className="font-medium text-slate-950">RAG Document Analyzer</span>
            {' '}— Doküman tabanlı AI asistanı
          </div>

          <div>Powered by LLM + Vector DB</div>
        </div>
      </footer>
    </div>
  );
}

export default App;