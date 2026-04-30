import { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, FileText, Clock, X, Loader2 } from 'lucide-react';
import { Message, MessageSource } from '../types';

interface ChatInterfaceProps {
  onSendMessage: (message: string) => Promise<{ answer: string; sources: MessageSource[] }>;
  onSummarize?: () => Promise<string>;
  hasDocuments: boolean;
}

export function ChatInterface({ onSendMessage, onSummarize, hasDocuments }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [selectedSources, setSelectedSources] = useState<MessageSource[] | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: input,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await onSendMessage(input);

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.answer,
        timestamp: new Date().toISOString(),
        sources: response.sources,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: 'Bir hata oluştu. Lütfen tekrar deneyin.',
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSummarize = async () => {
    if (isSummarizing || !onSummarize) return;

    const summaryMessage: Message = {
      id: `summary-init-${Date.now()}`,
      role: 'user',
      content: '📋 Dokümanları özetle',
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, summaryMessage]);
    setIsSummarizing(true);

    try {
      const summary = await onSummarize();

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: summary,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: 'Özet oluşturulurken bir hata oluştu.',
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsSummarizing(false);
    }
  };

  const renderMessageContent = (content: string) => {
    const segments = content.split(/```/);

    return segments.map((segment, index) => {
      if (index % 2 === 1) {
        return (
          <pre
            key={`code-${index}`}
            className="my-3 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
          >
            <code>{segment.trim()}</code>
          </pre>
        );
      }

      return segment
        .split('\n\n')
        .filter(Boolean)
        .map((paragraph, paragraphIndex) => (
          <p
            key={`text-${index}-${paragraphIndex}`}
            className="whitespace-pre-wrap break-words leading-7"
          >
            {paragraph}
          </p>
        ));
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-indigo-50">
            <Sparkles className="h-5 w-5 text-indigo-600" />
          </div>

          <div>
            <h3 className="font-semibold text-slate-950">RAG Asistanı</h3>
            <p className="text-xs text-slate-500">Dokümanlarınıza göre cevap üretir</p>
          </div>
        </div>

        {onSummarize && hasDocuments && (
          <button
            onClick={handleSummarize}
            disabled={isSummarizing}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSummarizing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Özetleniyor...
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" />
                Özetle
              </>
            )}
          </button>
        )}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-5">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-50 to-purple-50 shadow-sm ring-1 ring-indigo-100">
              <Sparkles className="h-8 w-8 text-indigo-600" />
            </div>

            <h4 className="mb-2 text-xl font-semibold text-slate-950">
              Dokümanlarınızla Sohbet Edin
            </h4>

            <p className="max-w-md text-sm leading-6 text-slate-500">
              Yüklediğiniz dokümanlar hakkında sorular sorabilir, özet alabilir veya bilgi
              çıkarımı yapabilirsiniz.
            </p>

            {!hasDocuments && (
              <p className="mt-4 flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 text-sm font-medium text-amber-700 ring-1 ring-amber-200">
                <Clock className="h-4 w-4" />
                Önce doküman yüklemelisiniz
              </p>
            )}

            {hasDocuments && (
              <div className="mt-6 space-y-3">
                <p className="text-sm font-medium text-slate-400">Örnek sorular</p>

                <div className="flex flex-wrap justify-center gap-2">
                  {['Dokümanlardaki ana konular neler?', 'Farkları neler?', 'Temel özet'].map(
                    (suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => setInput(suggestion)}
                        className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600 shadow-sm transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        {suggestion}
                      </button>
                    ),
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] px-4 py-3 shadow-sm ${
                  message.role === 'user'
                    ? 'rounded-2xl rounded-br-md bg-indigo-600 text-white'
                    : 'rounded-2xl rounded-bl-md border border-slate-200 bg-white text-slate-800'
                }`}
              >
                {message.role === 'assistant' ? (
                  <div className="space-y-3">{renderMessageContent(message.content)}</div>
                ) : (
                  <p className="whitespace-pre-wrap break-words">{message.content}</p>
                )}

                {message.sources && message.sources.length > 0 && (
                  <div className="mt-3 border-t border-slate-200 pt-3">
                    <button
                      onClick={() => setSelectedSources(message.sources ?? null)}
                      className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
                    >
                      <FileText className="h-3 w-3" />
                      {message.sources.length} kaynağı göster
                    </button>
                  </div>
                )}

                <div
                  className={`mt-2 text-xs ${
                    message.role === 'user' ? 'text-indigo-100' : 'text-slate-400'
                  }`}
                >
                  {new Date(message.timestamp).toLocaleTimeString('tr-TR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            </div>
          ))
        )}

        {isLoading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 shadow-sm">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
              <span className="text-sm text-slate-500">Yanıt oluşturuluyor...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="border-t border-slate-200 bg-white p-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={!hasDocuments ? 'Önce doküman yükleyin...' : 'Sorunuzu yazın...'}
              disabled={!hasDocuments || isLoading}
              rows={1}
              className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 placeholder-slate-400 outline-none transition focus:border-indigo-300 focus:bg-white focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
              style={{ minHeight: '48px', maxHeight: '120px' }}
            />
          </div>

          <button
            type="submit"
            disabled={!input.trim() || isLoading || !hasDocuments}
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
          </button>
        </div>
      </form>

      {selectedSources && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedSources(null);
            }
          }}
        >
          <div className="max-h-[80vh] w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <h3 className="font-semibold text-slate-950">Kaynaklar</h3>

              <button
                onClick={() => setSelectedSources(null)}
                className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[60vh] space-y-3 overflow-y-auto bg-slate-50/70 p-4">
              {selectedSources.map((source, index) => (
                <div
                  key={`${source.documentId}-${source.chunkIndex}-${index}`}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-slate-950">{source.documentName}</p>
                      <p className="text-sm text-slate-500">Chunk #{source.chunkIndex + 1}</p>
                    </div>

                    <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 ring-1 ring-indigo-100">
                      Benzerlik %{Math.max(0, Math.round(source.similarity * 100))}
                    </span>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                    {source.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}