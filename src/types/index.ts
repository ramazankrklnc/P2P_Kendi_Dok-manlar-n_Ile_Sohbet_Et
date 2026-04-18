export interface Document {
  id: string;
  filename: string;
  fileType: string;
  fileSize: number;
  chunkCount: number;
  uploadedAt: string;
  status: 'processing' | 'ready' | 'error';
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sources?: MessageSource[];
}

export interface MessageSource {
  documentId: string;
  documentName: string;
  chunkIndex: number;
  similarity: number;
  content: string;
}

export interface ChatRequest {
  question: string;
  documentIds?: string[];
}

export interface ChatResponse {
  answer: string;
  sources: MessageSource[];
}

export interface UploadResponse {
  documentId: string;
  filename: string;
  chunkCount: number;
  status: string;
}

export interface SummaryRequest {
  documentIds: string[];
}

export interface SummaryResponse {
  summary: string;
  documents: string[];
}