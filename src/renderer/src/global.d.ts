interface ElectronAPI {
  // 模型相关
  getModels: () => Promise<any[]>;
  saveModel: (model: any) => Promise<{ success: boolean }>;
  deleteModel: (modelId: string) => Promise<{ success: boolean }>;
  testConnection: (config: any) => Promise<{ success: boolean; message: string; latency?: number }>;
  fetchModels: (config: any) => Promise<string[]>;

  // 对话相关
  getConversations: () => Promise<any[]>;
  saveConversation: (conversation: any) => Promise<{ success: boolean }>;
  deleteConversation: (conversationId: string) => Promise<{ success: boolean }>;
  updateConversation: (conversation: any) => Promise<{ success: boolean }>;

  // 设置相关
  getSettings: () => Promise<any>;
  saveSettings: (settings: any) => Promise<{ success: boolean }>;

  // 消息相关
  sendMessage: (request: any) => Promise<any>;
  sendMessageStream: (request: any) => Promise<any>;

  // 流式消息监听
  onStreamChunk: (callback: (chunk: string) => void) => void;
  removeStreamChunkListener: () => void;

  // 窗口控制
  windowMinimize: () => Promise<void>;
  windowClose: () => Promise<void>;

  // 外部链接
  openExternal: (url: string) => Promise<{ success: boolean }>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};