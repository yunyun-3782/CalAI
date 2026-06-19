import { ArrowLeft } from 'lucide-react';

type Page = 'chat' | 'models' | 'add-model' | 'settings';

interface TitlebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
}

export function Titlebar({ currentPage, onNavigate }: TitlebarProps) {
  const isSubPage = currentPage !== 'chat';

  return (
    <div className="titlebar">
      <div className="titlebar-left">
        {isSubPage ? (
          <button className="titlebar-back-btn" onClick={() => onNavigate('chat')} title="返回对话">
            <ArrowLeft size={16} />
            <span>返回</span>
          </button>
        ) : (
          <>
            <img src="/logo.png" alt="CAL AI" className="titlebar-logo-img" />
            <div className="titlebar-logo">CAL AI</div>
          </>
        )}
      </div>

      <div className="titlebar-center" />

      <div className="window-controls">
        <button className="min-btn" onClick={() => window.electronAPI.windowMinimize()} aria-label="最小化">—</button>
        <button className="close-btn" onClick={() => window.electronAPI.windowClose()} aria-label="关闭">✕</button>
      </div>
    </div>
  );
}
