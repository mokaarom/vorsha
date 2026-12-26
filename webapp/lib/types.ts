export type LanguageMode = 'bilingual' | 'bn' | 'en';
export type ViewDensity = 'default' | 'compact' | 'spacious';
export type InputMode = 'text' | 'voice';
export type ActiveView = 'home' | 'settings' | 'upgrade' | 'chat' | 'voice';

export interface RagSource {
  id: number;
  title: string;
  section?: string;
  sourceFile: string;
  page?: number | null;
  excerpt: string;
  score: number;
}

export interface ChatAttachment {
  name: string;
  type: string;
  size: number;
  extractedText?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  inputMode?: InputMode;
  sources?: RagSource[];
  attachments?: ChatAttachment[];
  audioUrl?: string;
  createdAt?: string;
}

export interface ChatSummary {
  id: string;
  title: string;
  updatedAt?: string;
}

export interface HealthStatus {
  ollamaOk: boolean;
  ollamaModel: string;
  ollamaHasModel: boolean;
  voiceSidecarOk: boolean;
  ragChunks: number;
  sttReady: boolean;
  ttsBnReady: boolean;
  ttsEnReady: boolean;
}
