import { useState, useEffect } from 'react';
import { Plus, Trash2, CheckCircle, XCircle, Zap, Eye, EyeOff, ChevronDown, ChevronUp } from 'lucide-react';
import { showDialog } from '../components/Dialog';

type Page = 'chat' | 'models' | 'add-model' | 'settings';

interface ModelConfig {
  id: string;
  name: string;
  provider: 'deepseek' | 'openai' | 'claude' | 'xiaomi' | 'xiaomi-token' | 'custom';
  apiFormat?: 'openai' | 'anthropic';
  apiKey: string;
  baseUrl: string;
  model: string;
  isDefault: boolean;
  maxTokens?: number;
  contextLength?: number;
  prompt?: string;
}

interface ModelsPageProps {
  onNavigate: (page: Page) => void;
}

export function ModelsPage({ onNavigate }: ModelsPageProps) {
  const [models, setModels] = useState<ModelConfig[]>([]);
  const [testingModel, setTestingModel] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { success: boolean; message: string }>>({});
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [expandedModel, setExpandedModel] = useState<string | null>(null);
  const [editingSettings, setEditingSettings] = useState<Record<string, {
    useGlobalMaxTokens: boolean;
    maxTokens: number;
    useGlobalContext: boolean;
    contextLength: number;
    useGlobalPrompt: boolean;
    prompt: string;
  }>>({});

  useEffect(() => {
    loadModels();
  }, []);

  const loadModels = async () => {
    try {
      const data = await window.electronAPI.getModels();
      setModels(data);
      // 初始化编辑状态
      const settings: Record<string, any> = {};
      data.forEach((m: ModelConfig) => {
        settings[m.id] = {
          useGlobalMaxTokens: m.maxTokens === undefined,
          maxTokens: m.maxTokens ?? 4096,
          useGlobalContext: m.contextLength === undefined,
          contextLength: m.contextLength ?? 10,
          useGlobalPrompt: m.prompt === undefined,
          prompt: m.prompt ?? '',
        };
      });
      setEditingSettings(settings);
    } catch (error) {
      console.error('加载模型失败:', error);
    }
  };

  const deleteModel = async (modelId: string) => {
    const confirmed = await showDialog({
      type: 'confirm',
      title: '删除模型',
      message: '确定要删除这个模型吗？此操作不可撤销。',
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

  const setDefaultModel = async (modelId: string) => {
    try {
      const updatedModels = models.map((m) => ({
        ...m,
        isDefault: m.id === modelId,
      }));
      for (const model of updatedModels) {
        await window.electronAPI.saveModel(model);
      }
      setModels(updatedModels);
    } catch (error) {
      console.error('设置默认模型失败:', error);
    }
  };

  const saveModelSettings = async (modelId: string) => {
    const edit = editingSettings[modelId];
    if (!edit) return;
    const model = models.find((m) => m.id === modelId);
    if (!model) return;

    const updated = {
      ...model,
      maxTokens: edit.useGlobalMaxTokens ? undefined : edit.maxTokens,
      contextLength: edit.useGlobalContext ? undefined : edit.contextLength,
      prompt: edit.useGlobalPrompt ? undefined : edit.prompt || undefined,
    };

    await window.electronAPI.saveModel(updated);
    setModels(prev => prev.map(m => m.id === modelId ? updated : m));
  };

  const testConnection = async (model: ModelConfig) => {
    setTestingModel(model.id);
    setTestResults((prev) => ({
      ...prev,
      [model.id]: { success: false, message: '测试中...' },
    }));
    try {
      const result = await window.electronAPI.testConnection({
        apiKey: model.apiKey,
        baseUrl: model.baseUrl,
        model: model.model,
      });
      setTestResults((prev) => ({
        ...prev,
        [model.id]: result,
      }));
    } catch (error: any) {
      setTestResults((prev) => ({
        ...prev,
        [model.id]: { success: false, message: error.message },
      }));
    } finally {
      setTestingModel(null);
    }
  };

  const updateEditSetting = (modelId: string, key: string, value: any) => {
    setEditingSettings(prev => ({
      ...prev,
      [modelId]: { ...prev[modelId], [key]: value },
    }));
  };

  const getProviderLabel = (provider: string) => {
    const labels: Record<string, string> = {
      deepseek: 'DeepSeek',
      openai: 'OpenAI',
      claude: 'Claude',
      xiaomi: 'XiaomiMimo',
      'xiaomi-token': 'XiaomiMimo TokenPlan',
      custom: '自定义',
    };
    return labels[provider] || provider;
  };

  return (
    <div className="main-content">
      <div className="page-body">
        <div style={{ maxWidth: 800, margin: '0 auto 20px', textAlign: 'right' }}>
          <button className="primary-btn" onClick={() => onNavigate('add-model')}>
            <Plus size={16} />
            <span>添加模型</span>
          </button>
        </div>

        {models.length === 0 ? (
          <div className="empty-state">
            <Zap size={48} className="empty-state-icon" />
            <h2>暂无模型</h2>
            <p>点击"添加模型"按钮来添加您的第一个 AI 模型</p>
          </div>
        ) : (
          <div style={{ maxWidth: 800, margin: '0 auto' }}>
            {models.map((model) => {
              const edit = editingSettings[model.id];
              const isExpanded = expandedModel === model.id;
              return (
                <div key={model.id} className="card" style={{ marginBottom: 16 }}>
                  <div className="card-header">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="card-title">{model.name}</span>
                        <span className="badge">{getProviderLabel(model.provider)}</span>
                        {model.isDefault && <span className="badge">默认</span>}
                        {model.maxTokens !== undefined && <span className="badge">自定义 Token</span>}
                        {model.contextLength !== undefined && <span className="badge">自定义上下文</span>}
                        {model.prompt !== undefined && <span className="badge">自定义提示词</span>}
                      </div>
                      <div className="card-subtitle">{model.model}</div>
                    </div>
                    <div className="card-actions">
                      <button
                        className="icon-btn"
                        onClick={() => testConnection(model)}
                        disabled={testingModel === model.id}
                        title="测试连通性"
                      >
                        <Zap size={14} />
                      </button>
                      <button
                        className="icon-btn"
                        onClick={() => setDefaultModel(model.id)}
                        disabled={model.isDefault}
                        title={model.isDefault ? '已是默认' : '设为默认'}
                        style={model.isDefault ? { color: 'var(--accent-primary)', borderColor: 'var(--accent-primary)' } : undefined}
                      >
                        <CheckCircle size={14} />
                      </button>
                      <button
                        className="icon-btn"
                        onClick={() => setExpandedModel(isExpanded ? null : model.id)}
                        title={isExpanded ? '收起设置' : '展开设置'}
                      >
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                      <button
                        className="icon-btn danger"
                        onClick={() => deleteModel(model.id)}
                        title="删除"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* 基本信息 */}
                  <div className="card-grid">
                    <div>
                      <span className="label">API 地址: </span>
                      <span style={{ wordBreak: 'break-all' }}>{model.baseUrl}</span>
                    </div>
                    <div>
                      <span className="label">API 密钥: </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        {showKeys[model.id] ? model.apiKey : '••••••••'}
                        <button
                          onClick={() => setShowKeys(prev => ({ ...prev, [model.id]: !prev[model.id] }))}
                          style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: 2 }}
                          title={showKeys[model.id] ? '隐藏' : '显示'}
                        >
                          {showKeys[model.id] ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                      </span>
                    </div>
                  </div>

                  {/* 测试结果 */}
                  {testResults[model.id] && (
                    <div className={`test-result ${testResults[model.id].success ? 'success' : 'error'}`}>
                      {testResults[model.id].success ? <CheckCircle size={14} /> : <XCircle size={14} />}
                      <span>{testResults[model.id].message}</span>
                    </div>
                  )}

                  {/* 局部设置 */}
                  {isExpanded && edit && (
                    <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border-light)' }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-title)', marginBottom: 12 }}>
                        模型设置
                      </div>

                      {/* 最大 Token */}
                      <div style={{ marginBottom: 12 }}>
                        <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                          <button
                            className={`toggle-btn ${edit.useGlobalMaxTokens ? 'active' : ''}`}
                            onClick={() => { updateEditSetting(model.id, 'useGlobalMaxTokens', true); }}
                          >由全局设置托管</button>
                          <button
                            className={`toggle-btn ${!edit.useGlobalMaxTokens ? 'active' : ''}`}
                            onClick={() => { updateEditSetting(model.id, 'useGlobalMaxTokens', false); }}
                          >自定义</button>
                        </div>
                        {!edit.useGlobalMaxTokens && (
                          <input
                            type="range"
                            min={256} max={128000} step={256}
                            value={edit.maxTokens}
                            onChange={(e) => updateEditSetting(model.id, 'maxTokens', Number(e.target.value))}
                            style={{ width: '100%' }}
                          />
                        )}
                        <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 2 }}>
                          {edit.useGlobalMaxTokens ? '跟随全局设置' : `${edit.maxTokens} tokens`}
                        </div>
                      </div>

                      {/* 上下文长度 */}
                      <div style={{ marginBottom: 12 }}>
                        <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                          <button
                            className={`toggle-btn ${edit.useGlobalContext ? 'active' : ''}`}
                            onClick={() => { updateEditSetting(model.id, 'useGlobalContext', true); }}
                          >由全局设置托管</button>
                          <button
                            className={`toggle-btn ${!edit.useGlobalContext ? 'active' : ''}`}
                            onClick={() => { updateEditSetting(model.id, 'useGlobalContext', false); }}
                          >自定义</button>
                        </div>
                        {!edit.useGlobalContext && (
                          <input
                            type="range"
                            min={1} max={50}
                            value={edit.contextLength}
                            onChange={(e) => updateEditSetting(model.id, 'contextLength', Number(e.target.value))}
                            style={{ width: '100%' }}
                          />
                        )}
                        <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 2 }}>
                          {edit.useGlobalContext ? '跟随全局设置' : `${edit.contextLength} 条`}
                        </div>
                      </div>

                      {/* 提示词 */}
                      <div style={{ marginBottom: 12 }}>
                        <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                          <button
                            className={`toggle-btn ${edit.useGlobalPrompt ? 'active' : ''}`}
                            onClick={() => { updateEditSetting(model.id, 'useGlobalPrompt', true); }}
                          >由全局设置托管</button>
                          <button
                            className={`toggle-btn ${!edit.useGlobalPrompt ? 'active' : ''}`}
                            onClick={() => { updateEditSetting(model.id, 'useGlobalPrompt', false); }}
                          >自定义</button>
                        </div>
                        {!edit.useGlobalPrompt && (
                          <textarea
                            className="setting-textarea"
                            value={edit.prompt}
                            onChange={(e) => updateEditSetting(model.id, 'prompt', e.target.value)}
                            placeholder="输入此模型的专属提示词..."
                            style={{ minHeight: 80, fontSize: 13, fontFamily: 'monospace' }}
                          />
                        )}
                      </div>

                      <button
                        className="primary-btn"
                        onClick={() => saveModelSettings(model.id)}
                        style={{ marginTop: 4 }}
                      >
                        保存设置
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
