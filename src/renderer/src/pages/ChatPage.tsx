import { useState, useEffect, useRef } from 'react';
import { MessageSquare, Plus, Settings, ChevronLeft, ChevronRight, Send, Trash2, Settings2, AlertCircle, Pencil } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CustomSelect } from '../components/CustomSelect';
import { showDialog, showInputDialog } from '../components/Dialog';

type Page = 'chat' | 'models' | 'add-model' | 'settings';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  usage?: {
    promptTokens: number;
    completionTokens: number;
  };
}

interface Conversation {
  id: string;
  title: string;
  modelId: string;
  createdAt: Date;
  updatedAt: Date;
  messages: Message[];
}

interface ModelConfig {
  id: string;
  name: string;
  provider: string;
  apiKey: string;
  baseUrl: string;
  model: string;
  maxTokens: number;
  temperature: number;
  isDefault: boolean;
}

interface ChatPageProps {
  onNavigate: (page: Page) => void;
}

export function ChatPage({ onNavigate }: ChatPageProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [models, setModels] = useState<ModelConfig[]>([]);
  const [selectedModel, setSelectedModel] = useState<ModelConfig | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadConversations();
    loadModels();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadConversations = async () => {
    try {
      const data = await window.electronAPI.getConversations();
      setConversations(data);
      // 不自动选中任何对话，保持初始空状态
    } catch (error) {
      console.error('加载对话失败:', error);
    }
  };

  const loadModels = async () => {
    try {
      const data = await window.electronAPI.getModels();
      setModels(data);
      const defaultModel = data.find((m: ModelConfig) => m.isDefault);
      if (defaultModel) {
        setSelectedModel(defaultModel);
      } else if (data.length > 0) {
        setSelectedModel(data[0]);
      }
    } catch (error) {
      console.error('加载模型失败:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // 新建对话：只回到空状态，不立即创建
  const createNewConversation = () => {
    setCurrentConversation(null);
    setMessages([]);
    setInputMessage('');
  };

  const selectConversation = (conversation: Conversation) => {
    setCurrentConversation(conversation);
    setMessages(conversation.messages || []);
  };

  const deleteConversation = async (conversationId: string) => {
    const confirmed = await showDialog({
      type: 'confirm',
      title: '确认删除',
      message: '确定要删除这个对话吗？此操作不可撤销。',
      confirmText: '删除',
      cancelText: '取消',
    });
    if (!confirmed) return;

    try {
      await window.electronAPI.deleteConversation(conversationId);
      const updatedConversations = conversations.filter((c) => c.id !== conversationId);
      setConversations(updatedConversations);

      if (currentConversation?.id === conversationId) {
        setCurrentConversation(null);
        setMessages([]);
      }
    } catch (error) {
      console.error('删除对话失败:', error);
    }
  };

  const renameConversation = async (conversation: Conversation) => {
    const newTitle = await showInputDialog({
      title: '重命名对话',
      message: '输入新的对话名称：',
      defaultValue: conversation.title || '',
      placeholder: '对话名称',
      confirmText: '保存',
    });
    if (!newTitle || newTitle === conversation.title) return;
    try {
      const updated = { ...conversation, title: newTitle };
      await window.electronAPI.updateConversation(updated);
      setConversations(prev => prev.map(c => c.id === conversation.id ? updated : c));
      if (currentConversation?.id === conversation.id) {
        setCurrentConversation(updated);
      }
    } catch (error) {
      console.error('重命名失败:', error);
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || !selectedModel) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputMessage,
      timestamp: new Date(),
    };

    // 如果没有当前对话，先创建一个
    let activeConversation = currentConversation;
    if (!activeConversation) {
      activeConversation = {
        id: Date.now().toString(),
        title: inputMessage.slice(0, 50),
        modelId: selectedModel.id,
        createdAt: new Date(),
        updatedAt: new Date(),
        messages: [],
      };
      setConversations([activeConversation, ...conversations]);
      setCurrentConversation(activeConversation);
    }

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await window.electronAPI.sendMessage({
        modelId: selectedModel.id,
        messages: updatedMessages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
      });

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.content || '抱歉，我无法回复您的消息。',
        timestamp: new Date(),
        usage: response.usage || { promptTokens: 0, completionTokens: 0 },
      };

      const finalMessages = [...updatedMessages, assistantMessage];
      setMessages(finalMessages);

      const updatedConversation: Conversation = {
        ...activeConversation,
        messages: finalMessages,
        updatedAt: new Date(),
        title: activeConversation.messages.length === 0 ? inputMessage.slice(0, 50) : activeConversation.title,
      };

      await window.electronAPI.updateConversation(updatedConversation);
      setCurrentConversation(updatedConversation);
      setConversations(
        conversations.map((c) =>
          c.id === updatedConversation.id ? updatedConversation : c
        )
      );

      // 刷新侧边栏列表
      const freshConversations = await window.electronAPI.getConversations();
      setConversations(freshConversations);
    } catch (error) {
      console.error('发送消息失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {/* 左侧边栏 */}
      <div className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          {!sidebarCollapsed && <h2>CalAI</h2>}
          <button
            className="sidebar-toggle"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          >
            {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <div className="sidebar-actions">
          <button className="sidebar-btn" onClick={createNewConversation}>
            <Plus size={16} />
            {!sidebarCollapsed && <span>新建对话</span>}
          </button>
        </div>

        <div className="sidebar-list">
          {conversations.map((conversation) => (
            <div
              key={conversation.id}
              className={`sidebar-item ${currentConversation?.id === conversation.id ? 'active' : ''}`}
              onClick={() => selectConversation(conversation)}
            >
              <MessageSquare size={16} style={{ flexShrink: 0, color: 'var(--text-muted)' }} />
              {!sidebarCollapsed && (
                <span className="sidebar-item-text">
                  {conversation.title || '新对话'}
                </span>
              )}
              {!sidebarCollapsed && (
                <button
                  className="sidebar-item-delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteConversation(conversation.id);
                  }}
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <button
            className="sidebar-footer-btn"
            onClick={() => onNavigate('settings')}
          >
            <Settings size={16} />
            {!sidebarCollapsed && <span>全局设置</span>}
          </button>
        </div>
      </div>

      {/* 右侧主内容区 */}
      <div className="main-content">
        {/* 顶部工具栏 */}
        <div className="main-header">
          {currentConversation ? (
            <div className="main-header-title-group">
              <h1 className="main-header-title">
                {currentConversation.title || '新对话'}
              </h1>
              <button
                className="main-header-edit-btn"
                onClick={() => renameConversation(currentConversation)}
                title="重命名对话"
              >
                <Pencil size={14} />
              </button>
            </div>
          ) : (
            <h1 className="main-header-title">CalAI</h1>
          )}

          <div className="main-header-actions">
            <CustomSelect
              options={
                models.length === 0
                  ? [{ value: '', label: '请先添加模型' }]
                  : models.map((m) => ({ value: m.id, label: `${m.name} (${m.provider})` }))
              }
              value={selectedModel?.id || ''}
              onChange={(value) => {
                const model = models.find((m) => m.id === value);
                if (model) setSelectedModel(model);
              }}
              className="header-custom-select"
            />

            <button
              className="header-btn"
              onClick={() => onNavigate('models')}
            >
              <Settings2 size={14} />
              <span>模型管理</span>
            </button>
          </div>
        </div>

        {/* 消息区域 */}
        <div className="messages-area">
          {messages.length === 0 ? (
            <div className="messages-empty">
              <MessageSquare size={48} className="messages-empty-icon" />
              <h2>开始对话</h2>
              <p>选择一个模型并输入您的问题</p>
            </div>
          ) : (
            <div className="messages-container">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`message ${message.role === 'user' ? 'user' : 'assistant'}`}
                >
                  <div className="message-bubble">
                    {message.role === 'assistant' ? (
                      <div className="markdown-body">
                        <Markdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            a: ({ href, children }) => (
                              <a
                                href="#"
                                onClick={(e) => {
                                  e.preventDefault();
                                  if (href) window.electronAPI.openExternal(href);
                                }}
                                style={{ color: 'var(--accent-primary)', cursor: 'pointer' }}
                              >
                                {children}
                              </a>
                            ),
                          }}
                        >
                          {message.content}
                        </Markdown>
                      </div>
                    ) : (
                      <div>{message.content}</div>
                    )}
                    <div className="message-footer">
                      <span className="message-time">
                        {new Date(message.timestamp).toLocaleTimeString()}
                      </span>
                      {message.role === 'assistant' && message.usage && (message.usage.promptTokens > 0 || message.usage.completionTokens > 0) && (
                        <div className="message-usage-tooltip">
                          <AlertCircle size={13} className="message-usage-icon" />
                          <div className="message-usage-popup">
                            <div>输入：{message.usage.promptTokens} Tokens</div>
                            <div>输出：{message.usage.completionTokens} Tokens</div>
                            <div>模型：{selectedModel?.model || '未知'}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="message assistant">
                  <div className="typing-indicator">思考中...</div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* 输入区域 */}
        <div className="input-area">
          <div className="input-wrapper">
            <textarea
              className="input-field"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入您的问题..."
              disabled={!selectedModel}
            />
            <button
              className="send-btn"
              onClick={sendMessage}
              disabled={!inputMessage.trim() || !selectedModel || isLoading}
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}