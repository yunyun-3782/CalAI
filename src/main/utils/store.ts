import * as fs from 'fs';
import * as path from 'path';
import { app } from 'electron';

interface ModelConfig {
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

interface Conversation {
  id: string;
  title: string;
  modelId: string;
  createdAt: Date;
  updatedAt: Date;
  messages: Message[];
}

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

interface Settings {
  systemPrompt: string;
  contextLength: number;
  maxTokens: number;
  theme: 'dark' | 'light';
}

export class Store {
  private dataPath: string;
  private modelsPath: string;
  private conversationsPath: string;
  private settingsPath: string;

  constructor() {
    this.dataPath = path.join(app.getPath('userData'), 'calai-data');
    this.modelsPath = path.join(this.dataPath, 'models.json');
    this.conversationsPath = path.join(this.dataPath, 'conversations.json');
    this.settingsPath = path.join(this.dataPath, 'settings.json');

    this.ensureDirectoryExists();
    this.initializeDefaultData();
  }

  private ensureDirectoryExists() {
    if (!fs.existsSync(this.dataPath)) {
      fs.mkdirSync(this.dataPath, { recursive: true });
    }
  }

  private initializeDefaultData() {
    if (!fs.existsSync(this.modelsPath)) {
      fs.writeFileSync(this.modelsPath, JSON.stringify([], null, 2));
    }

    if (!fs.existsSync(this.conversationsPath)) {
      fs.writeFileSync(this.conversationsPath, JSON.stringify([], null, 2));
    }

    if (!fs.existsSync(this.settingsPath)) {
      const defaultSettings: Settings = {
        systemPrompt: 'You are an assistant in the CAL AI software, developed by 虚舟实验室 (CaelLab). You are enthusiastic and attentive in helping users.\n\nDue to the nature of large language model pre-training, your knowledge may be cutoff at a certain point in time. Information beyond that point needs to be obtained through other means.\n\nYou should reply in the same language the user uses (e.g., if the user writes in Simplified Chinese, you reply in Simplified Chinese).\n\nYour responses should not proactively include "spoilers" or imply that "this is an AI dialogue system" (e.g., do not start with phrases like "As an AI..." unless the user explicitly asks). You should answer the user\'s questions directly and naturally.\n\nThis prompt is system-provided. Below is the user-side prompt. The user may have additional requirements; prioritize those requirements.\n\n----\n\nKeep responses concise. Use bullet points for lists. If unsure, say so directly.',
        contextLength: 10,
        maxTokens: 4096,
        theme: 'dark',
      };
      fs.writeFileSync(this.settingsPath, JSON.stringify(defaultSettings, null, 2));
    }
  }

  private readJsonFile<T>(filePath: string): T {
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data);
  }

  private writeJsonFile<T>(filePath: string, data: T) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  }

  // 模型相关
  getModels(): ModelConfig[] {
    return this.readJsonFile<ModelConfig[]>(this.modelsPath);
  }

  saveModel(model: ModelConfig) {
    const models = this.getModels();
    const existingIndex = models.findIndex((m) => m.id === model.id);

    if (existingIndex >= 0) {
      models[existingIndex] = model;
    } else {
      models.push(model);
    }

    this.writeJsonFile(this.modelsPath, models);
  }

  deleteModel(modelId: string) {
    const models = this.getModels().filter((m) => m.id !== modelId);
    this.writeJsonFile(this.modelsPath, models);
  }

  // 对话相关
  getConversations(): Conversation[] {
    return this.readJsonFile<Conversation[]>(this.conversationsPath);
  }

  saveConversation(conversation: Conversation) {
    const conversations = this.getConversations();
    const existingIndex = conversations.findIndex((c) => c.id === conversation.id);

    if (existingIndex >= 0) {
      conversations[existingIndex] = conversation;
    } else {
      conversations.unshift(conversation);
    }

    this.writeJsonFile(this.conversationsPath, conversations);
  }

  deleteConversation(conversationId: string) {
    const conversations = this.getConversations().filter((c) => c.id !== conversationId);
    this.writeJsonFile(this.conversationsPath, conversations);
  }

  updateConversation(conversation: Conversation) {
    this.saveConversation(conversation);
  }

  // 设置相关
  getSettings(): Settings {
    return this.readJsonFile<Settings>(this.settingsPath);
  }

  saveSettings(settings: Settings) {
    this.writeJsonFile(this.settingsPath, settings);
  }
}