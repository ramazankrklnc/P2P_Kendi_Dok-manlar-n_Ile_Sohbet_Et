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

    setMessages(prev => [...prev, userMessage]);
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

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: 'Bir hata oluştu. Lütfen tekrar deneyin.',
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSummarize = async () => {
    if (isSummarizing) return;

    const summaryMessage: Message = {
      id: `summary-init-${Date.now()}`,
      role: 'user',
      content: '📋 Dokümanları özetle',
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, summaryMessage]);
    setIsSummarizing(true);

    try {
      const summary = await onSummarize!();
      
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: summary,
        timestamp: new Date().toISOString(),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: 'Özet oluşturulurken bir hata oluştu.',
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMessage]);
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
            className="my-3 overflow-x-auto rounded-lg bg-gray-200/70 px-3 py-2 text-sm dark:bg-gray-950"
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
    <div className="flex flex-col h-full bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
      {/* Chat Header */}
      <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-500" />
          <h3 className="font-medium text-gray-700 dark:text-gray-300">
            RAG Asistanı
          </h3>
        </div>
        
        {onSummarize && hasDocuments && (
          <button
            onClick={handleSummarize}
            disabled={isSummarizing}
            className="px-3 py-1.5 text-sm bg-indigo-100 dark:bg-indigo-900/30 hover:bg-indigo-200 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
          >
            {isSummarizing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Özetleniyor...
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                Özetle
              </>
            )}
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 rounded-full flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8 text-indigo-500" />
            </div>
            <h4 className="text-lg font-medium text-gray-800 dark:text-gray-200 mb-1">
              Dokümanlarınızla Sohbet Edin
            </h4>
            <p className="text-gray-500 dark:text-gray-400 max-w-md">
              Yüklediğiniz dokümanlar hakkında sorular sorabilir, özet alabilir veya bilgi çıkarımı yapabilirsiniz.
            </p>
            
            {!hasDocuments && (
              <p className="text-sm text-amber-600 dark:text-amber-400 mt-3 flex items-center gap-1">
                <Clock className="w-4 h-4" />
                Önce doküman yüklemelisiniz
              </p>
            )}
            
            {hasDocuments && (
              <div className="mt-4 space-y-2">
                <p className="text-sm text-gray-400 dark:text-gray-500">Örnek sorular:</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {['Dokümanlardaki ana konular neler?', 'Farkları neler?', 'Temel özet'].map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => setInput(suggestion)}
                      className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-900 hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-lg transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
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
                className={`max-w-[85%] ${
                  message.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-2xl rounded-br-md'
                    : 'bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200 rounded-2xl rounded-bl-md'
                } px-4 py-3`}
              >
                {message.role === 'assistant' ? (
                  <div className="space-y-3">
                    {renderMessageContent(message.content)}
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap break-words">{message.content}</p>
                )}
                
                {message.sources && message.sources.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                    <button
                      onClick={() => setSelectedSources(message.sources ?? null)}
                      className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 flex items-center gap-1"
                    >
                      <FileText className="w-3 h-3" />
                      {message.sources.length} kaynağı göster
                    </button>
                  </div>
                )}
                
                <div className={`mt-2 text-xs ${message.role === 'user' ? 'text-indigo-200' : 'text-gray-500 dark:text-gray-400'}`}>
                  {new Date(message.timestamp).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))
        )}
        
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 dark:bg-gray-900 rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-gray-500" />
              <span className="text-gray-500 dark:text-gray-400 text-sm">Yanıt oluşturuluyor...</span>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={!hasDocuments ? 'Önce doküman yükleyin...' : 'Sorunuzu yazın...'}
              disabled={!hasDocuments || isLoading}
              rows={1}
              className="w-full px-4 py-2.5 bg-gray-100 dark:bg-gray-900 text-white placeholder-gray-400 border-0 rounded-xl resize-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ minHeight: '44px', maxHeight: '120px' }}
            />
          </div>
          <button
            type="submit"
            disabled={!input.trim() || isLoading || !hasDocuments}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white rounded-xl transition-colors flex items-center gap-2"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </div>
      </form>

      {/* Sources Modal */}
      {selectedSources && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedSources(null);
            }
          }}
        >
          <div className="max-h-[80vh] w-full max-w-2xl overflow-hidden rounded-xl bg-white shadow-xl dark:bg-gray-800">
            <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-900">
              <h3 className="font-medium text-gray-700 dark:text-gray-300">Kaynaklar</h3>
              <button onClick={() => setSelectedSources(null)}>
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="max-h-[60vh] space-y-3 overflow-y-auto p-4">
              {selectedSources.map((source, index) => (
                <div
                  key={`${source.documentId}-${source.chunkIndex}-${index}`}
                  className="rounded-xl border border-gray-200 p-4 dark:border-gray-700"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {source.documentName}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Chunk #{source.chunkIndex + 1}
                      </p>
                    </div>
                    <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                      Benzerlik %{Math.max(0, Math.round(source.similarity * 100))}
                    </span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">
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