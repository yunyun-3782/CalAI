import { useState } from 'react';
import { CheckCircle, XCircle, Zap, Loader2 } from 'lucide-react';
import { CustomSelect } from '../components/CustomSelect';

type Page = 'chat' | 'models' | 'add-model' | 'settings';
type ApiFormat = 'openai' | 'anthropic';

interface PresetProvider {
  id: string;
  name: string;
  baseUrl: string;
  apiFormat: ApiFormat;
  description: string;
}

const presetProviders: PresetProvider[] = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1/',
    apiFormat: 'openai',
    description: 'DeepSeek AI 提供的高性能大语言模型',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1/',
    apiFormat: 'openai',
    description: 'OpenAI 提供的 GPT 系列模型',
  },
  {
    id: 'claude',
    name: 'Claude (Anthropic)',
    baseUrl: 'https://api.anthropic.com/v1/',
    apiFormat: 'anthropic',
    description: 'Anthropic 提供的 Claude 系列模型',
  },
  {
    id: 'xiaomi',
    name: 'XiaomiMimo',
    baseUrl: 'https://api.xiaomimimo.com/v1',
    apiFormat: 'openai',
    description: '小米 MiMo 按量付费，支持 OpenAI / Anthropic 双格式',
  },
  {
    id: 'xiaomi-tokenplan',
    name: 'XiaomiMimo TokenPlan',
    baseUrl: 'https://token-plan-cn.xiaomimimo.com/v1',
    apiFormat: 'openai',
    description: '小米 MiMo 订阅制 TokenPlan，适合高频使用',
  },
  {
    id: 'custom',
    name: '自定义',
    baseUrl: '',
    apiFormat: 'openai',
    description: '兼容 OpenAI / Anthropic API 格式的第三方服务',
  },
];

interface AddModelPageProps {
  onNavigate: (page: Page) => void;
}

export function AddModelPage({ onNavigate }: AddModelPageProps) {
  const [step, setStep] = useState<'provider' | 'config'>('provider');
  const [apiFormat, setApiFormat] = useState<ApiFormat>('openai');
  const [selectedProvider, setSelectedProvider] = useState<string>('');
  const [formatLocked, setFormatLocked] = useState(true);
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [modelName, setModelName] = useState('');
  const [nameManuallyEdited, setNameManuallyEdited] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const [serverModels, setServerModels] = useState<string[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsFetched, setModelsFetched] = useState(false);
  const [useCustomModel, setUseCustomModel] = useState(false);

  const handleProviderSelect = (providerId: string) => {
    const provider = presetProviders.find((p) => p.id === providerId)!;
    setSelectedProvider(providerId);
    setApiFormat(provider.apiFormat);
    setFormatLocked(providerId !== 'custom');
    setBaseUrl(provider.baseUrl);
    setSelectedModel('');
    setModelName('');
    setNameManuallyEdited(false);
    setServerModels([]);
    setModelsFetched(false);
    setUseCustomModel(false);
    setStep('config');
    setTestResult(null);
  };

  const handleFetchModels = async () => {
    if (!apiKey || !baseUrl) return;

    setModelsLoading(true);
    setTestResult(null);

    try {
      const models = await window.electronAPI.fetchModels({ apiKey, baseUrl, apiFormat });
      setServerModels(models);
      setModelsFetched(true);

      if (models.length > 0) {
        setUseCustomModel(false);
        setSelectedModel(models[0]);
        if (!nameManuallyEdited) {
          setModelName(models[0]);
        }
      } else {
        setUseCustomModel(true);
        setSelectedModel('');
      }
    } catch {
      setServerModels([]);
      setModelsFetched(true);
      setUseCustomModel(true);
      setSelectedModel('');
    } finally {
      setModelsLoading(false);
    }
  };

  const testConnection = async () => {
    if (!apiKey || !baseUrl || !selectedModel) {
      setTestResult({ success: false, message: '请填写完整的配置信息' });
      return;
    }

    setIsTesting(true);
    setTestResult(null);

    try {
      const result = await window.electronAPI.testConnection({ apiKey, baseUrl, model: selectedModel, apiFormat });
      setTestResult(result);
    } catch (error: any) {
      setTestResult({ success: false, message: error.message });
    } finally {
      setIsTesting(false);
    }
  };

  const saveModel = async () => {
    if (!apiKey || !baseUrl || !selectedModel) {
      setTestResult({ success: false, message: '请填写完整的配置信息' });
      return;
    }

    try {
      const model = {
        id: Date.now().toString(),
        name: displayName,
        provider: selectedProvider as any,
        apiFormat,
        apiKey,
        baseUrl,
        model: selectedModel,
        isDefault: false,
      };

      await window.electronAPI.saveModel(model);
      onNavigate('models');
    } catch (error: any) {
      setTestResult({ success: false, message: `保存失败: ${error.message}` });
    }
  };

  const currentProvider = presetProviders.find((p) => p.id === selectedProvider);

  // 自动计算显示名称：手动编辑 > 模型名 > 厂商名 > "CAL AI"
  const computedName = selectedModel || currentProvider?.name || 'CAL AI';
  const displayName = nameManuallyEdited ? (modelName || computedName) : computedName;

  // 步骤 1：选择厂商
  if (step === 'provider') {
    return (
      <div className="main-content">
        <div className="page-body">
          <div className="form-card">
            <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-title)', marginBottom: 8 }}>
              选择 AI 厂商
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>
              选择您要使用的 AI 服务提供商
            </p>
            <div className="provider-grid">
              {presetProviders.map((provider) => (
                <button key={provider.id} className="provider-card" onClick={() => handleProviderSelect(provider.id)}>
                  <h3>{provider.name}</h3>
                  <p>{provider.description}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 步骤 2：配置表单（所有厂商统一入口）
  return (
    <div className="main-content">
      <div className="page-body">
        <div className="form-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <button className="back-btn" onClick={() => setStep('provider')}>← 返回</button>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-title)' }}>
                配置 {currentProvider?.name || '模型'}
              </h3>
            </div>
          </div>

          {/* API 格式 —— 自定义可选，预设锁定 */}
          <div className="form-group">
            <label className="form-label">API 格式</label>
            {formatLocked ? (
              <div className="form-input" style={{ opacity: 0.6, cursor: 'not-allowed', display: 'flex', alignItems: 'center', gap: 6 }}>
                {apiFormat === 'openai' ? 'OpenAI' : 'Anthropic'}
                <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>（厂商锁定）</span>
              </div>
            ) : (
              <CustomSelect
                options={[
                  { value: 'openai', label: 'OpenAI 格式（通用）' },
                  { value: 'anthropic', label: 'Anthropic 格式（Claude）' },
                ]}
                value={apiFormat}
                onChange={(v) => setApiFormat(v as ApiFormat)}
              />
            )}
          </div>

          <div className="form-group">
            <label className="form-label">模型显示名称</label>
            <input
              className="form-input"
              type="text"
              value={nameManuallyEdited ? modelName : displayName}
              onChange={(e) => {
                setModelName(e.target.value);
                setNameManuallyEdited(true);
              }}
              placeholder="选择模型后自动生成"
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              API 密钥 {apiFormat === 'anthropic' && <span style={{ color: 'var(--text-dim)' }}>（x-api-key）</span>}
            </label>
            <input className="form-input" type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder={apiFormat === 'anthropic' ? 'sk-ant-...' : 'sk-...'} />
          </div>

          <div className="form-group">
            <label className="form-label">API 地址</label>
            <input className="form-input" type="text" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder={apiFormat === 'anthropic' ? 'https://api.anthropic.com/v1/' : 'https://api.openai.com/v1/'} />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <label className="form-label" style={{ marginBottom: 0 }}>模型</label>
              {apiFormat === 'openai' && (
                <button className="header-btn" style={{ padding: '4px 12px', fontSize: 12 }} onClick={handleFetchModels} disabled={!apiKey || !baseUrl || modelsLoading}>
                  {modelsLoading ? <><Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} /> 获取中...</> : '从服务器获取'}
                </button>
              )}
            </div>

            {modelsFetched && serverModels.length > 0 && !useCustomModel ? (
              <CustomSelect options={serverModels.map((m) => ({ value: m, label: m }))} value={selectedModel} onChange={(v) => { setSelectedModel(v); if (!nameManuallyEdited) setModelName(v); }} placeholder="选择模型" />
            ) : (
              <input className="form-input" type="text" value={selectedModel} onChange={(e) => { setSelectedModel(e.target.value); if (!nameManuallyEdited) setModelName(e.target.value); }} placeholder={apiFormat === 'anthropic' ? 'claude-3-opus-20240229' : 'gpt-4o'} />
            )}

            {modelsFetched && serverModels.length === 0 && (
              <p style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 4 }}>服务器未返回模型列表，请手动输入模型 ID</p>
            )}
            {modelsFetched && serverModels.length > 0 && !useCustomModel && (
              <button style={{ fontSize: 12, color: 'var(--accent-primary)', marginTop: 4, background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => { setUseCustomModel(true); setSelectedModel(''); }}>
                手动输入模型 ID
              </button>
            )}
          </div>

          <p style={{ fontSize: 12, color: 'var(--text-dim)', margin: '12px 0 0', padding: '8px 12px', background: 'var(--bg-card)', borderRadius: 6, border: '1px solid var(--border-light)' }}>
            最大 Token 数等参数在全局设置中统一配置，所有模型共享。
          </p>

          {testResult && (
            <div className={`test-result ${testResult.success ? 'success' : 'error'}`}>
              {testResult.success ? <CheckCircle size={14} /> : <XCircle size={14} />}
              <span>{testResult.message}</span>
            </div>
          )}

          <div className="form-actions">
            <button className="secondary-btn" onClick={testConnection} disabled={isTesting || !apiKey || !baseUrl || !selectedModel}>
              <Zap size={16} />
              <span>{isTesting ? '测试中...' : '测试连通性'}</span>
            </button>
            <button className="primary-btn" onClick={saveModel} disabled={!testResult?.success}>
              <CheckCircle size={16} />
              <span>保存模型</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}