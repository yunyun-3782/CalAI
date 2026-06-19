export interface ModelConfig {
  id: string;
  name: string;
  provider: 'deepseek' | 'openai' | 'claude' | 'custom';
  apiFormat: 'openai' | 'anthropic';
  apiKey: string;
  baseUrl: string;
  model: string;
  isDefault: boolean;
  maxTokens?: number;
  contextLength?: number;
  prompt?: string;
}

export interface Conversation {
  id: string;
  title: string;
  modelId: string;
  createdAt: Date;
  updatedAt: Date;
  messages: Message[];
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

export interface Settings {
  systemPrompt: string;
  contextLength: number;
  maxTokens: number;
  theme: 'dark' | 'light';
}

export interface TestConnectionRequest {
  apiKey: string;
  baseUrl: string;
  model: string;
  apiFormat: 'openai' | 'anthropic';
}

export interface TestConnectionResponse {
  success: boolean;
  message: string;
  latency?: number;
}

export interface ChatRequest {
  modelId: string;
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
  }>;
  stream?: boolean;
}

export interface ChatResponse {
  id: string;
  content: string;
  finishReason: string;
}