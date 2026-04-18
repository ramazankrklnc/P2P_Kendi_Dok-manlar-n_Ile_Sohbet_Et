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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-purple-50 dark:from-gray-950 dark:via-gray-900 dark:to-indigo-950">
      {/* Header */}
      <header className="border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-950/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                  RAG Document Analyzer
                </h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Yapay Zeka Destekli Doküman Analiz Sistemi
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${
                  backendConnected
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                    : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    backendConnected ? 'bg-green-500 animate-pulse' : 'bg-amber-500'
                  }`}
                />
                {backendConnected ? 'Backend bağlı' : 'Backend bekleniyor'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {appError && (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            {appError}
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex gap-2 mb-8 bg-white dark:bg-gray-900 p-1.5 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 w-fit mx-auto sm:mx-0">
          <button
            onClick={() => setActiveTab('upload')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg transition-all duration-200 ${
              activeTab === 'upload'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Doküman Yükle</span>
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg transition-all duration-200 ${
              activeTab === 'chat'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <Sparkles className="w-5 h-5" />
            <span>Chat & Analiz</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-1 space-y-6">
            {activeTab === 'upload' ? (
              <>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <Layout className="w-5 h-5 text-indigo-500" />
                    Doküman Yükle
                  </h2>
                  <DocumentUploader onUpload={handleUpload} isUploading={isUploading} />
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-indigo-500" />
                    Yükleme Durumu
                  </h2>
                  {isLoadingDocuments && (
                    <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
                      Mevcut dokümanlar yükleniyor...
                    </p>
                  )}
                  <DocumentList 
                    documents={documents} 
                    onDelete={handleDeleteDocument}
                  />
                </div>
              </>
            ) : (
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-500" />
                  Yüklenen Dokümanlar
                </h2>
                {isLoadingDocuments && (
                  <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
                    Mevcut dokümanlar yükleniyor...
                  </p>
                )}
                <DocumentList 
                  documents={documents} 
                  onDelete={handleDeleteDocument}
                />
              </div>
            )}

            {/* RAG Info Card */}
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/30 dark:to-purple-950/30 rounded-xl p-4 border border-indigo-200 dark:border-indigo-800">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-500" />
                RAG Pipeline
              </h3>
              <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 bg-indigo-100 dark:bg-indigo-900/50 rounded-full flex items-center justify-center text-xs font-medium text-indigo-600 dark:text-indigo-400">1</span>
                  <span>Doküman Metne Çevirme</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 bg-indigo-100 dark:bg-indigo-900/50 rounded-full flex items-center justify-center text-xs font-medium text-indigo-600 dark:text-indigo-400">2</span>
                  <span>Chunking (Parçalama)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 bg-indigo-100 dark:bg-indigo-900/50 rounded-full flex items-center justify-center text-xs font-medium text-indigo-600 dark:text-indigo-400">3</span>
                  <span>Embedding Oluşturma</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 bg-indigo-100 dark:bg-indigo-900/50 rounded-full flex items-center justify-center text-xs font-medium text-indigo-600 dark:text-indigo-400">4</span>
                  <span>Vektör DB Kayıt</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 bg-indigo-100 dark:bg-indigo-900/50 rounded-full flex items-center justify-center text-xs font-medium text-indigo-600 dark:text-indigo-400">5</span>
                  <span>Retrieval & LLM Cevap</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Chat */}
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

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-800 mt-16 bg-white/50 dark:bg-gray-950/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              <span className="font-medium text-gray-900 dark:text-white">RAG Document Analyzer</span>
              {' '}— Doküman tabanlı AI asistanı
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
              <span>Powered by LLM + Vector DB</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;