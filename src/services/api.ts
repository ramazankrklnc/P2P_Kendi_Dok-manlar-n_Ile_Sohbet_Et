import {
  ChatRequest,
  ChatResponse,
  Document,
  SummaryRequest,
  SummaryResponse,
  UploadResponse,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

async function parseError(response: Response): Promise<never> {
  let message = 'İstek sırasında bir hata oluştu.';

  try {
    const data = await response.json();
    if (typeof data?.detail === 'string') {
      message = data.detail;
    }
  } catch {
    const text = await response.text();
    if (text) {
      message = text;
    }
  }

  throw new Error(message);
}

export const api = {
  async uploadDocuments(files: File[]): Promise<UploadResponse[]> {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });

    const response = await fetch(`${API_BASE_URL}/api/documents/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      return parseError(response);
    }

    return response.json();
  },

  async getDocuments(): Promise<Document[]> {
    const response = await fetch(`${API_BASE_URL}/api/documents`);

    if (!response.ok) {
      return parseError(response);
    }

    return response.json();
  },

  async chat(request: ChatRequest): Promise<ChatResponse> {
    const response = await fetch(`${API_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      return parseError(response);
    }

    return response.json();
  },

  async summarize(request: SummaryRequest): Promise<SummaryResponse> {
    const response = await fetch(`${API_BASE_URL}/api/chat/summarize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      return parseError(response);
    }

    return response.json();
  },

  async deleteDocument(documentId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/api/documents/${documentId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      return parseError(response);
    }
  },
};

// Mock API for demo purposes (when backend is not available)
export const mockApi = {
  async uploadDocuments(files: File[]): Promise<UploadResponse[]> {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    return files.map(file => ({
      documentId: `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      filename: file.name,
      chunkCount: Math.floor(Math.random() * 20) + 5,
      status: 'ready',
    }));
  },

  async getDocuments(): Promise<Document[]> {
    return mockDocuments;
  },

  async chat(request: ChatRequest): Promise<ChatResponse> {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const question = request.question.toLowerCase();
    let answer = '';
    
    // Demo responses based on keywords
    if (question.includes('özet')) {
      answer = '📄 **Döküman Özeti:**\n\nYüklediğiniz dokümanlar genel olarak konu hakkında kapsamlı bilgi sunmaktadır. Ana başlıklar şunlardır:\n\n1. Giriş ve temel kavramlar\n2. Detaylı açıklamalar\n3. Örnekler ve use case\'ler\n4. Sonuç ve öneriler\n\nBu dokümanlar birleştirildiğinde, konunun farklı açılardan ele alındığı görülmektedir.';
    } else if (question.includes('fark')) {
      answer = '📊 **Farklar Analizi:**\n\nDokümanlar arasındaki temel farklar şunlardır:\n\n- **Doküman A:** Daha teknik detaylar içeriyor\n- **Doküman B:** Pratik örnekler üzerine yoğunlaşıyor\n- **Ortak nokta:** Her iki doküman da aynı temel kavramları ele alıyor';
    } else {
      answer = '🤖 **RAG Yanıtı:**\n\nYüklenen dokümanlara dayanarak söylenebilir ki: "' + request.question + '" konusu dokümanlarınızda ele alınmaktadır.\n\n**Öne Çıkan Bilgiler:**\n• Doküman 1\'de bu konunun teorik temelleri anlatılıyor\n• Doküman 2\'de pratik uygulamalar yer alıyor\n• Ortak yaklaşım: Her iki kaynak da önemi vurguluyor\n\nDaha spesifik bir soru sorarsanız daha detaylı bilgi verebilirim.';
    }

    return {
      answer,
      sources: mockDocuments.slice(0, 2).map((doc, i) => ({
        documentId: doc.id,
        documentName: doc.filename,
        chunkIndex: Math.floor(Math.random() * 10),
        similarity: 0.85 - (i * 0.1),
        content: 'Bu chunk içerik örnek metnidir. Gerçek doküman içeriğinden alınan ilgili parça...',
      })),
    };
  },

  async summarize(request: SummaryRequest): Promise<SummaryResponse> {
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    return {
      summary: `**📋 Birleştirilmiş Özet**\n\nSeçilen ${request.documentIds.length} dokümanın birleşik analizi:\n\nBu dokümanlar, konunun farklı boyutlarını kapsamlı bir şekilde ele alıyor. Her biri tamamlayıcı nitelikte ve bir araya geldiğinde konuyu bütüncül bir perspektiften sunuyor.\n\n**Ana Temalar:**\n1. Konsept ve teori\n2. Uygulama ve pratik\n3. Örnekler ve senaryolar\n4. Sonuçlar ve çıkarımlar\n\n**Genel Görüş:** Dokümanlar birbirini destekleyici içeriğe sahip ve okuyucuya kapsamlı bir anlayış sağlıyor.`,
      documents: request.documentIds,
    };
  },
};

// Mock documents for demo
const mockDocuments: Document[] = [
  {
    id: 'doc-1',
    filename: 'rapor.pdf',
    fileType: 'pdf',
    fileSize: 2048576,
    chunkCount: 15,
    uploadedAt: new Date(Date.now() - 3600000).toISOString(),
    status: 'ready',
  },
  {
    id: 'doc-2',
    filename: 'notlar.docx',
    fileType: 'docx',
    fileSize: 524288,
    chunkCount: 8,
    uploadedAt: new Date(Date.now() - 7200000).toISOString(),
    status: 'ready',
  },
];