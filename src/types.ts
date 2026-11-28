export type WorkspaceMode = 'chat' | 'code';

export type ThinkingDepth = 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH';

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'pdf' | 'text' | 'docx';
  /** Base64 string without data: prefix (for images/pdfs) */
  base64?: string;
  /** Preview data URL for images */
  previewUrl?: string;
  /** Extracted text content for text/code/docx/pdf fallback */
  extractedText?: string;
  /** Image dimensions if available */
  dimensions?: { width: number; height: number };
}

export interface GroundingSource {
  title: string;
  url: string;
  domain?: string;
}

export interface CodeArtifact {
  id: string;
  title: string;
  language: string;
  code: string;
  previewable: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  attachments?: Attachment[];
  groundingSources?: GroundingSource[];
  searchQueries?: string[];
  engineUsed?: string;
  fallbackPath?: string[];
  errorNote?: string;
  createdAt: number;
}

export interface ModelOption {
  id: string;
  name: string;
  family: string;
  specialty: 'auto' | 'coding' | 'reasoning' | 'fullstack' | 'multimodal';
  provider: string;
  tier: 'auto' | 'flagship' | 'mid' | 'fast';
}

export interface Conversation {
  id: string;
  title: string;
  mode: WorkspaceMode;
  messages: ChatMessage[];
  updatedAt: number;
}
