import * as https from 'https';
import * as http from 'http';

type ApiFormat = 'openai' | 'anthropic';

interface TestConnectionRequest {
  apiKey: string;
  baseUrl: string;
  model: string;
  apiFormat: ApiFormat;
}

interface TestConnectionResponse {
  success: boolean;
  message: string;
  latency?: number;
}

interface ChatRequest {
  modelId: string;
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
  }>;
  stream?: boolean;
}

interface ModelConfig {
  id: string;
  name: string;
  provider: string;
  apiFormat: ApiFormat;
  apiKey: string;
  baseUrl: string;
  model: string;
  maxTokens?: number;
  contextLength?: number;
  prompt?: string;
}

export class ApiTester {
  // 根据 apiFormat 构建测试请求
  async testConnection(config: TestConnectionRequest): Promise<TestConnectionResponse> {
    const startTime = Date.now();

    try {
      if (config.apiFormat === 'anthropic') {
        return await this.testAnthropicConnection(config, startTime);
      } else {
        return await this.testOpenAIConnection(config, startTime);
      }
    } catch (error: any) {
      return { success: false, message: `连接失败: ${error.message}` };
    }
  }

  // OpenAI 格式测试
  private async testOpenAIConnection(
    config: TestConnectionRequest,
    startTime: number
  ): Promise<TestConnectionResponse> {
    let url = config.baseUrl;
    if (!url.endsWith('/')) url += '/';
    url += 'chat/completions';

    const body = JSON.stringify({
      model: config.model,
      messages: [{ role: 'user', content: 'Hello' }],
      max_tokens: 10,
    });

    const response = await this.makeRequest(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body,
    });

    const latency = Date.now() - startTime;

    if (response.statusCode === 200) {
      return { success: true, message: '连接成功', latency };
    } else {
      return {
        success: false,
        message: `连接失败: HTTP ${response.statusCode} - ${response.body}`,
      };
    }
  }

  // Anthropic 格式测试
  private async testAnthropicConnection(
    config: TestConnectionRequest,
    startTime: number
  ): Promise<TestConnectionResponse> {
    let url = config.baseUrl;
    if (!url.endsWith('/')) url += '/';
    url += 'messages';

    const body = JSON.stringify({
      model: config.model,
      max_tokens: 10,
      messages: [{ role: 'user', content: 'Hello' }],
    });

    const response = await this.makeRequest(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body,
    });

    const latency = Date.now() - startTime;

    if (response.statusCode === 200) {
      return { success: true, message: '连接成功', latency };
    } else {
      return {
        success: false,
        message: `连接失败: HTTP ${response.statusCode} - ${response.body}`,
      };
    }
  }

  // 发送消息到 AI
  async sendMessage(request: ChatRequest): Promise<any> {
    const { Store } = await import('./store.js');
    const storeInstance = new Store();
    const models = storeInstance.getModels();
    const model = models.find((m) => m.id === request.modelId) as ModelConfig | undefined;

    if (!model) {
      return { content: '请先配置模型' };
    }

    // 拼接 system prompt: 使用模型级覆盖或全局
    const settings = storeInstance.getSettings();
    const systemPrompt = model.prompt || settings.systemPrompt || '';
    const messagesWithPrompt = [
      ...(systemPrompt ? [{ role: 'system' as const, content: systemPrompt }] : []),
      ...request.messages,
    ];

    // 使用模型级覆盖或全局
    const maxTokens = model.maxTokens ?? settings.maxTokens;

    const apiFormat = model.apiFormat || 'openai';

    if (apiFormat === 'anthropic') {
      return this.sendAnthropicMessage(model, { ...request, messages: messagesWithPrompt }, maxTokens);
    } else {
      return this.sendOpenAIMessage(model, { ...request, messages: messagesWithPrompt }, maxTokens);
    }
  }

  private async sendOpenAIMessage(model: any, request: ChatRequest, maxTokens?: number): Promise<any> {
    let url = model.baseUrl;
    if (!url.endsWith('/')) url += '/';
    url += 'chat/completions';

    const { Store } = await import('./store.js');
    const settings = new Store().getSettings();
    const effectiveMaxTokens = maxTokens ?? settings.maxTokens ?? 4096;

    const body = JSON.stringify({
      model: model.model,
      messages: request.messages,
      max_tokens: effectiveMaxTokens,
    });

    const response = await this.makeRequest(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${model.apiKey}`,
      },
      body,
    });

    if (response.statusCode === 200) {
      const data = JSON.parse(response.body);
      const usage = data.usage || {};
      return {
        content: data.choices?.[0]?.message?.content || '无响应内容',
        usage: {
          promptTokens: usage.prompt_tokens || 0,
          completionTokens: usage.completion_tokens || 0,
        },
      };
    } else {
      return { content: `API 错误: HTTP ${response.statusCode} - ${response.body}` };
    }
  }

  private async sendAnthropicMessage(model: any, request: ChatRequest, maxTokens?: number): Promise<any> {
    let url = model.baseUrl;
    if (!url.endsWith('/')) url += '/';
    url += 'messages';

    const { Store } = await import('./store.js');
    const settings = new Store().getSettings();
    const effectiveMaxTokens = maxTokens ?? settings.maxTokens ?? 4096;

    // 提取 system message
    const systemMsg = request.messages.find((m) => m.role === 'system');
    const nonSystemMessages = request.messages.filter((m) => m.role !== 'system');

    const bodyObj: any = {
      model: model.model,
      max_tokens: effectiveMaxTokens,
      messages: nonSystemMessages,
    };
    if (systemMsg) {
      bodyObj.system = systemMsg.content;
    }

    const response = await this.makeRequest(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': model.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(bodyObj),
    });

    if (response.statusCode === 200) {
      const data = JSON.parse(response.body);
      const usage = data.usage || {};
      return {
        content: data.content?.[0]?.text || '无响应内容',
        usage: {
          promptTokens: usage.input_tokens || 0,
          completionTokens: usage.output_tokens || 0,
        },
      };
    } else {
      return { content: `API 错误: HTTP ${response.statusCode} - ${response.body}` };
    }
  }

  // 从服务器获取模型列表
  async fetchModels(config: { apiKey: string; baseUrl: string; apiFormat: ApiFormat }): Promise<string[]> {
    try {
      let url = config.baseUrl;
      if (!url.endsWith('/')) url += '/';

      if (config.apiFormat === 'anthropic') {
        // Anthropic 没有公开的模型列表端点，返回空数组
        return [];
      }

      // OpenAI 格式：GET /v1/models
      url += 'models';

      const response = await this.makeRequest(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
      });

      if (response.statusCode === 200) {
        const data = JSON.parse(response.body);
        if (data.data && Array.isArray(data.data)) {
          return data.data
            .map((m: any) => m.id)
            .filter((id: string) => id && typeof id === 'string')
            .sort();
        }
      }
      return [];
    } catch {
      return [];
    }
  }

  // 流式发送消息
  async sendMessageStream(
    request: ChatRequest,
    onChunk: (chunk: string) => void
  ): Promise<any> {
    return { success: false, message: '请先配置模型' };
  }

  // 发送 HTTP 请求
  private makeRequest(
    url: string,
    options: {
      method: string;
      headers: Record<string, string>;
      body?: string;
    }
  ): Promise<{ statusCode: number; body: string }> {
    return new Promise((resolve, reject) => {
      const urlObj = new URL(url);
      const isHttps = urlObj.protocol === 'https:';
      const client = isHttps ? https : http;

      const req = client.request(
        url,
        { method: options.method, headers: options.headers },
        (res) => {
          let data = '';
          res.on('data', (chunk) => { data += chunk; });
          res.on('end', () => {
            resolve({ statusCode: res.statusCode || 0, body: data });
          });
        }
      );

      req.on('error', (error) => reject(error));
      if (options.body) req.write(options.body);
      req.end();
    });
  }
}