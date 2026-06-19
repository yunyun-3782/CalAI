import { app, BrowserWindow, ipcMain, Menu, shell } from 'electron';
import * as path from 'path';
import { Store } from './utils/store';
import { ApiTester } from './utils/api-tester';

let mainWindow: BrowserWindow | null = null;
let store: Store;
let apiTester: ApiTester;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    icon: path.join(__dirname, '../../build/icon.ico'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    frame: false,
    backgroundColor: '#0d0d15',
    show: false,
  });

  Menu.setApplicationMenu(null);
  mainWindow.setMenuBarVisibility(false);
  mainWindow.setAutoHideMenuBar(true);

  // 开发环境加载 Vite 开发服务器，生产环境加载打包后的文件
  if (!app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// 注册 IPC 处理器
function setupIpcHandlers() {
  // 模型相关
  ipcMain.handle('get-models', () => {
    return store.getModels();
  });

  ipcMain.handle('save-model', (event, model) => {
    store.saveModel(model);
    return { success: true };
  });

  ipcMain.handle('delete-model', (event, modelId) => {
    store.deleteModel(modelId);
    return { success: true };
  });

  ipcMain.handle('test-connection', async (event, config) => {
    return await apiTester.testConnection(config);
  });

  ipcMain.handle('fetch-models', async (event, config) => {
    return await apiTester.fetchModels(config);
  });

  // 对话相关
  ipcMain.handle('get-conversations', () => {
    return store.getConversations();
  });

  ipcMain.handle('save-conversation', (event, conversation) => {
    store.saveConversation(conversation);
    return { success: true };
  });

  ipcMain.handle('delete-conversation', (event, conversationId) => {
    store.deleteConversation(conversationId);
    return { success: true };
  });

  ipcMain.handle('update-conversation', (event, conversation) => {
    store.updateConversation(conversation);
    return { success: true };
  });

  // 打开外部链接
  ipcMain.handle('open-external', (event, url: string) => {
    shell.openExternal(url);
    return { success: true };
  });

  // 设置相关
  ipcMain.handle('get-settings', () => {
    return store.getSettings();
  });

  ipcMain.handle('save-settings', (event, settings) => {
    store.saveSettings(settings);
    return { success: true };
  });

  // 发送消息到 AI
  ipcMain.handle('send-message', async (event, request) => {
    return await apiTester.sendMessage(request);
  });

  // 流式消息
  ipcMain.handle('send-message-stream', async (event, request) => {
    return await apiTester.sendMessageStream(request, (chunk) => {
      mainWindow?.webContents.send('stream-chunk', chunk);
    });
  });

  // 窗口控制
  ipcMain.handle('window-minimize', () => {
    mainWindow?.minimize();
  });

  ipcMain.handle('window-close', () => {
    mainWindow?.close();
  });
}

app.whenReady().then(() => {
  store = new Store();
  apiTester = new ApiTester();
  setupIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});