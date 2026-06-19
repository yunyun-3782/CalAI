import { useState, useEffect } from 'react';
import { Titlebar } from './components/Titlebar';
import { Dialog } from './components/Dialog';
import { ChatPage } from './pages/ChatPage';
import { ModelsPage } from './pages/ModelsPage';
import { AddModelPage } from './pages/AddModelPage';
import { SettingsPage } from './pages/SettingsPage';

type Page = 'chat' | 'models' | 'add-model' | 'settings';

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('chat');
  // 初始化主题（从设置中读取，类似 GPCL 的 initTheme）
  useEffect(() => {
    const initTheme = async () => {
      try {
        const settings = await window.electronAPI.getSettings();
        const t = settings.theme || 'dark';
        if (t === 'light') {
          document.body.classList.add('light-mode');
        } else {
          document.body.classList.remove('light-mode');
        }
      } catch {
        // 默认深色主题
      }
    };
    initTheme();
  }, []);

  const handleThemeChange = (_theme: 'dark' | 'light') => {};

  return (
    <>
      <Titlebar currentPage={currentPage} onNavigate={setCurrentPage} />
      <div className="app-layout">
        {currentPage === 'chat' && <ChatPage onNavigate={setCurrentPage} />}
        {currentPage === 'models' && <ModelsPage onNavigate={setCurrentPage} />}
        {currentPage === 'add-model' && <AddModelPage onNavigate={setCurrentPage} />}
        {currentPage === 'settings' && <SettingsPage onThemeChange={handleThemeChange} />}
      </div>
      <Dialog />
    </>
  );
}

export default App;