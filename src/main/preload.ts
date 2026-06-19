import { contextBridge, ipcRenderer } from 'electron';

// 暴露给渲染进程的 API
contextBridge.exposeInMainWorld('electronAPI', {
  // 模型相关
  getModels: () => ipcRenderer.invoke('get-models'),
  saveModel: (model: any) => ipcRenderer.invoke('save-model', model),
  deleteModel: (modelId: string) => ipcRenderer.invoke('delete-model', modelId),
  testConnection: (config: any) => ipcRenderer.invoke('test-connection', config),
  fetchModels: (config: any) => ipcRenderer.invoke('fetch-models', config),

  // 对话相关
  getConversations: () => ipcRenderer.invoke('get-conversations'),
  saveConversation: (conversation: any) => ipcRenderer.invoke('save-conversation', conversation),
  deleteConversation: (conversationId: string) => ipcRenderer.invoke('delete-conversation', conversationId),
  updateConversation: (conversation: any) => ipcRenderer.invoke('update-conversation', conversation),

  // 设置相关
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings: any) => ipcRenderer.invoke('save-settings', settings),

  // 消息相关
  sendMessage: (request: any) => ipcRenderer.invoke('send-message', request),
  sendMessageStream: (request: any) => ipcRenderer.invoke('send-message-stream', request),

  // 流式消息监听
  onStreamChunk: (callback: (chunk: string) => void) => {
    ipcRenderer.on('stream-chunk', (_event, chunk) => callback(chunk));
  },

  removeStreamChunkListener: () => {
    ipcRenderer.removeAllListeners('stream-chunk');
  },

  // 窗口控制
  windowMinimize: () => ipcRenderer.invoke('window-minimize'),
  windowClose: () => ipcRenderer.invoke('window-close'),

  // 外部链接
  openExternal: (url: string) => ipcRenderer.invoke('open-external', url),
});