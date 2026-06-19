export const PRESET_PROVIDERS = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1/',
    models: ['deepseek-chat', 'deepseek-coder', 'deepseek-reasoner'],
    description: 'DeepSeek AI 提供的高性能大语言模型',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1/',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
    description: 'OpenAI 提供的 GPT 系列模型',
  },
  {
    id: 'claude',
    name: 'Claude',
    baseUrl: 'https://api.anthropic.com/v1/',
    models: ['claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307'],
    description: 'Anthropic 提供的 Claude 系列模型',
  },
  {
    id: 'custom',
    name: '自定义',
    baseUrl: '',
    models: [],
    description: '自定义 OpenAI 兼容 API',
  },
];

export const DEFAULT_SETTINGS = {
  systemPrompt: '你是一个有用的AI助手。',
  contextLength: 10,
  theme: 'dark' as const,
};

export const APP_NAME = 'CalAI';
export const APP_VERSION = '1.0.0';