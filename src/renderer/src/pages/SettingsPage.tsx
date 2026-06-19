import { useState, useEffect } from 'react';
import { FileText, Hash, Palette, Info, Settings2, Settings, Eye, EyeOff, Trash2 } from 'lucide-react';
import { showDialog } from '../components/Dialog';

type SettingsTab = 'prompt' | 'models' | 'context' | 'maxTokens' | 'theme' | 'compat' | 'about';

interface Settings {
  systemPrompt: string;
  contextLength: number;
  maxTokens: number;
  theme: 'dark' | 'light';
}

interface ModelConfig {
  id: string;
  name: string;
  provider: string;
  apiFormat: 'openai' | 'anthropic';
  apiKey: string;
  baseUrl: string;
  model: string;
  isDefault: boolean;
  maxTokens?: number;
  contextLength?: number;
  prompt?: string;
}

interface SettingsPageProps {
  onThemeChange: (theme: 'dark' | 'light') => void;
}

// 系统固定 prompt（不可编辑）
const SYSTEM_PROMPT_FIXED = `You are an assistant in the CAL AI software, developed by 虚舟实验室 (CaelLab). You are enthusiastic and attentive in helping users.

Due to the nature of large language model pre-training, your knowledge may be cutoff at a certain point in time. Information beyond that point needs to be obtained through other means.

You should reply in the same language the user uses (e.g., if the user writes in Simplified Chinese, you reply in Simplified Chinese).

Your responses should not proactively include "spoilers" or imply that "this is an AI dialogue system" (e.g., do not start with phrases like "As an AI..." unless the user explicitly asks). You should answer the user's questions directly and naturally.

This prompt is system-provided. Below is the user-side prompt. The user may have additional requirements; prioritize those requirements.

----`;

// 默认用户 prompt
const DEFAULT_USER_PROMPT = 'Keep responses concise. Use bullet points for lists. If unsure, say so directly.';

// 恢复默认时的完整设置
const DEFAULT_SETTINGS: Settings = {
  systemPrompt: SYSTEM_PROMPT_FIXED + '\n\n' + DEFAULT_USER_PROMPT,
  contextLength: 10,
  maxTokens: 4096,
  theme: 'dark',
};

// 从完整 prompt 中提取用户部分
function extractUserPrompt(fullPrompt: string): string {
  const separator = '\n\n----\n\n';
  const idx = fullPrompt.lastIndexOf(separator);
  if (idx !== -1) {
    return fullPrompt.slice(idx + separator.length);
  }
  if (fullPrompt.startsWith(SYSTEM_PROMPT_FIXED)) {
    return fullPrompt.slice(SYSTEM_PROMPT_FIXED.length).trim();
  }
  return fullPrompt;
}

// 拼接完整 prompt
function buildFullPrompt(userPrompt: string): string {
  return SYSTEM_PROMPT_FIXED + '\n\n' + userPrompt;
}

function getProviderLabel(provider: string): string {
  const labels: Record<string, string> = {
    deepseek: 'DeepSeek',
    openai: 'OpenAI',
    claude: 'Claude',
    custom: '自定义',
  };
  return labels[provider] || provider;
}

function getApiFormatLabel(format: string): string {
  return format === 'anthropic' ? 'Anthropic 格式' : 'OpenAI 格式';
}

export function SettingsPage({ onThemeChange }: SettingsPageProps) {
  const [settings, setSettings] = useState<Settings>({
    systemPrompt: '',
    contextLength: 10,
    maxTokens: 4096,
    theme: 'dark',
  });
  const [activeTab, setActiveTab] = useState<SettingsTab>('prompt');
  const [userPrompt, setUserPrompt] = useState('');
  const [models, setModels] = useState<ModelConfig[]>([]);
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});

  useEffect(() => {
    loadSettings();
    loadModels();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await window.electronAPI.getSettings();
      setSettings(data);
      setUserPrompt(extractUserPrompt(data.systemPrompt || ''));
    } catch (error) {
      console.error('加载设置失败:', error);
    }
  };

  const loadModels = async () => {
    try {
      const data = await window.electronAPI.getModels();
      setModels(data);
    } catch (error) {
      console.error('加载模型失败:', error);
    }
  };

  const updateSettings = async (newSettings: Settings) => {
    setSettings(newSettings);
    try {
      await window.electronAPI.saveSettings(newSettings);
    } catch (error) {
      console.error('保存设置失败:', error);
    }
  };

  const saveUserPrompt = (newUserPrompt: string) => {
    setUserPrompt(newUserPrompt);
    const fullPrompt = buildFullPrompt(newUserPrompt);
    updateSettings({ ...settings, systemPrompt: fullPrompt });
  };

  const applyTheme = (theme: 'dark' | 'light') => {
    if (theme === 'light') {
      document.body.classList.add('light-mode');
    } else {
      document.body.classList.remove('light-mode');
    }
    onThemeChange(theme);
  };

  const handleResetAll = async () => {
    // 第一步：确认对话框
    const confirmed = await showDialog({
      type: 'warning',
      title: '恢复默认设置',
      message: '确定要将所有设置恢复为默认值吗？此操作不可撤销。',
      confirmText: '恢复',
      cancelText: '取消',
    });
    if (!confirmed) return;

    setSettings(DEFAULT_SETTINGS);
    setUserPrompt(DEFAULT_USER_PROMPT);
    applyTheme(DEFAULT_SETTINGS.theme);
    try {
      await window.electronAPI.saveSettings(DEFAULT_SETTINGS);
    } catch (error) {
      console.error('恢复默认失败:', error);
    }
  };

  const updateModelOverride = async (modelId: string, field: 'maxTokens' | 'contextLength' | 'prompt', value: number | string | undefined) => {
    const updatedModels = models.map((m) => {
      if (m.id === modelId) {
        return { ...m, [field]: value };
      }
      return m;
    });
    setModels(updatedModels);

    const targetModel = updatedModels.find((m) => m.id === modelId);
    if (targetModel) {
      try {
        await window.electronAPI.saveModel(targetModel);
      } catch (error) {
        console.error('保存模型设置失败:', error);
      }
    }
  };

  const handleDeleteModel = async (modelId: string, modelName: string) => {
    const confirmed = await showDialog({
      type: 'warning',
      title: '删除模型',
      message: `确定要删除模型"${modelName}"吗？此操作不可撤销。`,
      confirmText: '删除',
      cancelText: '取消',
    });
    if (!confirmed) return;

    try {
      await window.electronAPI.deleteModel(modelId);
      setModels(models.filter((m) => m.id !== modelId));
    } catch (error) {
      console.error('删除模型失败:', error);
    }
  };

  const toggleKeyVisibility = (modelId: string) => {
    setShowKeys((prev) => ({ ...prev, [modelId]: !prev[modelId] }));
  };

  const navItems: { key: SettingsTab; label: string; icon: React.ReactNode }[] = [
    { key: 'prompt', label: '系统提示词', icon: <FileText size={16} /> },
    { key: 'models', label: '模型设置', icon: <Settings2 size={16} /> },
    { key: 'context', label: '上下文长度', icon: <Hash size={16} /> },
    { key: 'maxTokens', label: '最大 Token', icon: <Hash size={16} /> },
    { key: 'theme', label: '外观', icon: <Palette size={16} /> },
    { key: 'compat', label: '兼容性', icon: <Settings size={16} /> },
    { key: 'about', label: '关于', icon: <Info size={16} /> },
  ];

  return (
    <div className="main-content">
      <div className="settings-layout">
        <div className="settings-sidebar">
          {navItems.map((item) => (
            <div
              key={item.key}
              className={`settings-nav-item ${activeTab === item.key ? 'active' : ''}`}
              onClick={() => setActiveTab(item.key)}
            >
              {item.icon}
              <span>{item.label}</span>
            </div>
          ))}
          <div style={{ flex: 1 }} />
        </div>

        <div className="settings-content">
          {activeTab === 'prompt' && (
            <div className="setting-card">
              <h3>提示词设置</h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
                在下方输入您的自定义提示词，每次发送消息时会自动拼接在系统指令之后。
              </p>

              <label className="form-label" style={{ fontSize: 12, color: 'var(--accent-primary)', marginBottom: 4 }}>
                您的提示词
              </label>
              <textarea
                className="setting-textarea"
                value={userPrompt}
                onChange={(e) => saveUserPrompt(e.target.value)}
                placeholder="在此输入您的自定义提示词..."
                style={{ minHeight: 200, fontFamily: 'monospace', fontSize: 13, lineHeight: 1.6 }}
              />

              <div style={{ marginTop: 8 }}>
                <button className="header-btn" style={{ fontSize: 12 }} onClick={() => saveUserPrompt(DEFAULT_USER_PROMPT)}>
                  恢复默认提示词
                </button>
              </div>
            </div>
          )}

          {activeTab === 'models' && (
            <div className="setting-card">
              <h3>模型设置</h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
                配置每个模型的独立参数，未设置的将使用全局值。
              </p>

              {models.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-dim)', textAlign: 'center', padding: 24 }}>
                  暂无已添加的模型，请先在"模型管理"中添加模型。
                </p>
              ) : (
                models.map((model) => (
                  <div
                    key={model.id}
                    style={{
                      border: '1px solid var(--border-primary)',
                      borderRadius: 8,
                      padding: 16,
                      marginBottom: 16,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 14 }}>
                          {model.name}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                          {getProviderLabel(model.provider)} · {getApiFormatLabel(model.apiFormat)}
                        </div>
                      </div>
                    </div>

                    {/* API 密钥 */}
                    <div className="form-group" style={{ marginBottom: 12 }}>
                      <label className="form-label" style={{ fontSize: 12 }}>API 密钥</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <input
                          className="form-input"
                          type={showKeys[model.id] ? 'text' : 'password'}
                          value={model.apiKey}
                          readOnly
                          style={{ flex: 1, fontSize: 12, fontFamily: 'monospace' }}
                        />
                        <button
                          className="icon-btn"
                          onClick={() => toggleKeyVisibility(model.id)}
                          title={showKeys[model.id] ? '隐藏' : '显示'}
                        >
                          {showKeys[model.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button
                          className="icon-btn danger"
                          onClick={() => handleDeleteModel(model.id, model.name)}
                          title="删除模型"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* 最大 Token */}
                    <div className="form-group" style={{ marginBottom: 12 }}>
                      <label className="form-label" style={{ fontSize: 12 }}>最大 Token</label>
                      <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
                        <button
                          className="header-btn"
                          style={{
                            fontSize: 12,
                            ...(model.maxTokens === undefined
                              ? { background: 'var(--accent-primary)', color: '#fff', borderColor: 'var(--accent-primary)' }
                              : {}),
                          }}
                          onClick={() => updateModelOverride(model.id, 'maxTokens', undefined)}
                        >
                          由全局设置托管
                        </button>
                        <button
                          className="header-btn"
                          style={{
                            fontSize: 12,
                            ...(model.maxTokens !== undefined
                              ? { background: 'var(--accent-primary)', color: '#fff', borderColor: 'var(--accent-primary)' }
                              : {}),
                          }}
                          onClick={() => updateModelOverride(model.id, 'maxTokens', model.maxTokens ?? settings.maxTokens)}
                        >
                          自定义
                        </button>
                      </div>
                      {model.maxTokens !== undefined && (
                        <div className="setting-range">
                          <input
                            type="range"
                            min={256}
                            max={128000}
                            step={256}
                            value={model.maxTokens}
                            onChange={(e) => updateModelOverride(model.id, 'maxTokens', Number(e.target.value))}
                          />
                          <span className="setting-range-value">{model.maxTokens}</span>
                        </div>
                      )}
                    </div>

                    {/* 上下文长度 */}
                    <div className="form-group" style={{ marginBottom: 12 }}>
                      <label className="form-label" style={{ fontSize: 12 }}>上下文长度</label>
                      <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
                        <button
                          className="header-btn"
                          style={{
                            fontSize: 12,
                            ...(model.contextLength === undefined
                              ? { background: 'var(--accent-primary)', color: '#fff', borderColor: 'var(--accent-primary)' }
                              : {}),
                          }}
                          onClick={() => updateModelOverride(model.id, 'contextLength', undefined)}
                        >
                          由全局设置托管
                        </button>
                        <button
                          className="header-btn"
                          style={{
                            fontSize: 12,
                            ...(model.contextLength !== undefined
                              ? { background: 'var(--accent-primary)', color: '#fff', borderColor: 'var(--accent-primary)' }
                              : {}),
                          }}
                          onClick={() => updateModelOverride(model.id, 'contextLength', model.contextLength ?? settings.contextLength)}
                        >
                          自定义
                        </button>
                      </div>
                      {model.contextLength !== undefined && (
                        <div className="setting-range">
                          <input
                            type="range"
                            min={1}
                            max={50}
                            value={model.contextLength}
                            onChange={(e) => updateModelOverride(model.id, 'contextLength', Number(e.target.value))}
                          />
                          <span className="setting-range-value">{model.contextLength} 条</span>
                        </div>
                      )}
                    </div>

                    {/* 提示词 */}
                    <div className="form-group">
                      <label className="form-label" style={{ fontSize: 12 }}>提示词</label>
                      <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
                        <button
                          className="header-btn"
                          style={{
                            fontSize: 12,
                            ...(model.prompt === undefined
                              ? { background: 'var(--accent-primary)', color: '#fff', borderColor: 'var(--accent-primary)' }
                              : {}),
                          }}
                          onClick={() => updateModelOverride(model.id, 'prompt', undefined)}
                        >
                          由全局设置托管
                        </button>
                        <button
                          className="header-btn"
                          style={{
                            fontSize: 12,
                            ...(model.prompt !== undefined
                              ? { background: 'var(--accent-primary)', color: '#fff', borderColor: 'var(--accent-primary)' }
                              : {}),
                          }}
                          onClick={() => updateModelOverride(model.id, 'prompt', model.prompt ?? '')}
                        >
                          自定义
                        </button>
                      </div>
                      {model.prompt !== undefined && (
                        <textarea
                          className="setting-textarea"
                          value={model.prompt}
                          onChange={(e) => updateModelOverride(model.id, 'prompt', e.target.value)}
                          placeholder="在此输入该模型的自定义提示词..."
                          style={{ minHeight: 100, fontFamily: 'monospace', fontSize: 12, lineHeight: 1.6 }}
                        />
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'context' && (
            <div className="setting-card">
              <h3>上下文长度</h3>
              <p>设置发送给 AI 的历史消息数量。较大的值会消耗更多 Token，但能提供更好的上下文理解。</p>
              <div className="setting-range">
                <input
                  type="range"
                  min={1}
                  max={50}
                  value={settings.contextLength}
                  onChange={(e) => {
                    const newSettings = { ...settings, contextLength: Number(e.target.value) };
                    updateSettings(newSettings);
                  }}
                />
                <span className="setting-range-value">{settings.contextLength} 条</span>
              </div>
            </div>
          )}

          {activeTab === 'maxTokens' && (
            <div className="setting-card">
              <h3>最大 Token 数</h3>
              <p>控制 AI 单次回复的最大长度。所有添加的模型共享此设置，由全局统一管理。</p>
              <div className="setting-range">
                <input
                  type="range"
                  min={256}
                  max={128000}
                  step={256}
                  value={settings.maxTokens}
                  onChange={(e) => {
                    const newSettings = { ...settings, maxTokens: Number(e.target.value) };
                    updateSettings(newSettings);
                  }}
                />
                <span className="setting-range-value">{settings.maxTokens}</span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 8 }}>
                推荐值：日常对话 4096，代码生成 8192，长文写作 16384
              </p>
            </div>
          )}

          {activeTab === 'theme' && (
            <div className="setting-card">
              <h3>外观</h3>
              <p>选择应用的外观主题。</p>
              <div className="theme-grid">
                <button
                  className={`theme-card ${settings.theme === 'dark' ? 'selected' : ''}`}
                  onClick={() => {
                    const newSettings = { ...settings, theme: 'dark' as const };
                    updateSettings(newSettings);
                    applyTheme('dark');
                  }}
                >
                  <div className="theme-preview" style={{ backgroundColor: '#1a1a2e', border: '2px solid #2a2a4a' }} />
                  <span style={{ color: 'var(--text-primary)', fontSize: 13 }}>深色</span>
                </button>

                <button
                  className={`theme-card ${settings.theme === 'light' ? 'selected' : ''}`}
                  onClick={() => {
                    const newSettings = { ...settings, theme: 'light' as const };
                    updateSettings(newSettings);
                    applyTheme('light');
                  }}
                >
                  <div className="theme-preview" style={{ backgroundColor: '#f0f8ff', border: '2px solid #cce0ff' }} />
                  <span style={{ color: 'var(--text-primary)', fontSize: 13 }}>浅色</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'compat' && (
            <div className="setting-card">
              <h3>兼容性</h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
                恢复应用的所有设置为默认值。此操作不可撤销。
              </p>
              <button
                className="header-btn"
                style={{ color: 'var(--accent-danger)', borderColor: 'var(--accent-danger)' }}
                onClick={handleResetAll}
              >
                恢复所有默认设置
              </button>
            </div>
          )}

          {activeTab === 'about' && (
            <div className="setting-card">
              <h3>关于 CAL AI</h3>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                <p>版本: 1.0.0</p>
                <p>CAL AI 是一款基于 Electron 的桌面端 AI 聊天客户端。</p>
                <p>支持 DeepSeek、OpenAI、Claude、XiaomiMimo 等主流 AI 模型。</p>
                <p style={{ marginTop: 12 }}>
                  <a
                    href="https://www.caellab.com/2026/calai"
                    target="_blank"
                    rel="noreferrer"
                    className="primary-btn"
                    style={{ display: 'inline-flex', textDecoration: 'none' }}
                  >
                    访问官网
                  </a>
                </p>
                <p style={{ marginTop: 12, color: 'var(--text-dim)', fontSize: 12 }}>
                  Developed by 虚舟实验室 (CaelLab)
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
