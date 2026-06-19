## 1. 架构设计
```mermaid
graph TB
    subgraph "Electron 主进程"
        A[Main Process] --> B[IPC Communication]
        B --> C[File System]
        B --> D[Network Requests]
    end
    
    subgraph "渲染进程 (React)"
        E[React App] --> F[State Management]
        F --> G[UI Components]
        G --> H[Chat Interface]
        G --> I[Model Management]
        G --> J[Settings]
    end
    
    subgraph "外部服务"
        K[DeepSeek API]
        L[OpenAI API]
        M[Claude API]
        N[Custom APIs]
    end
    
    B <--> E
    D --> K
    D --> L
    D --> M
    D --> N
```

## 2. 技术描述
- **前端**：React@18 + TypeScript@5 + Vite@5
- **桌面框架**：Electron@28+
- **UI 组件**：原生 CSS + CSS Modules
- **状态管理**：React Context + useReducer
- **构建工具**：Electron Builder
- **包管理**：npm

## 3. 路由定义
由于是 Electron 桌面应用，使用 React Router 进行页面路由管理：

| 路由 | 用途 |
|------|------|
| `/` | 主界面（对话界面 + 侧边栏） |
| `/models` | 模型管理页面 |
| `/models/add` | 添加新模型页面 |
| `/settings` | 设置页面 |

## 4. API 定义

### 4.1 模型配置接口
```typescript
interface ModelConfig {
  id: string;
  name: string;
  provider: 'deepseek' | 'openai' | 'claude' | 'custom';
  apiKey: string;
  baseUrl: string;
  model: string;
  maxTokens: number;
  temperature: number;
  isDefault: boolean;
}

interface PresetProvider {
  id: string;
  name: string;
  baseUrl: string;
  models: string[];
  description: string;
}
```

### 4.2 对话接口
```typescript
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

interface ChatRequest {
  modelId: string;
  messages: Message[];
  stream?: boolean;
}

interface ChatResponse {
  id: string;
  content: string;
  finishReason: string;
}
```

### 4.3 连通性测试接口
```typescript
interface TestConnectionRequest {
  apiKey: string;
  baseUrl: string;
  model: string;
}

interface TestConnectionResponse {
  success: boolean;
  message: string;
  latency?: number;
}
```

## 5. 数据模型

### 5.1 数据模型定义
```mermaid
erDiagram
    MODEL_CONFIG {
        string id PK
        string name
        string provider
        string apiKey
        string baseUrl
        string model
        int maxTokens
        float temperature
        boolean isDefault
        datetime createdAt
        datetime updatedAt
    }
    
    CONVERSATION {
        string id PK
        string title
        string modelId FK
        datetime createdAt
        datetime updatedAt
    }
    
    MESSAGE {
        string id PK
        string conversationId FK
        string role
        string content
        datetime timestamp
    }
    
    SETTINGS {
        string id PK
        string systemPrompt
        int contextLength
        string theme
    }
    
    CONVERSATION ||--o{ MESSAGE : contains
    MODEL_CONFIG ||--o{ CONVERSATION : uses
```

## 6. 项目结构
```
calai/
├── src/
│   ├── main/                    # Electron 主进程
│   │   ├── main.ts             # 主进程入口
│   │   ├── ipc-handlers.ts     # IPC 通信处理
│   │   ├── preload.ts          # 预加载脚本
│   │   └── utils/
│   │       ├── store.ts        # 数据存储
│   │       └── api-tester.ts   # API 连通性测试
│   │
│   ├── renderer/               # React 渲染进程
│   │   ├── src/
│   │   │   ├── App.tsx         # 主应用组件
│   │   │   ├── main.tsx        # React 入口
│   │   │   ├── components/     # 通用组件
│   │   │   │   ├── Chat/
│   │   │   │   ├── Sidebar/
│   │   │   │   ├── ModelManager/
│   │   │   │   └── Settings/
│   │   │   ├── contexts/       # React Context
│   │   │   ├── hooks/          # 自定义 Hooks
│   │   │   ├── pages/          # 页面组件
│   │   │   ├── services/       # 服务层
│   │   │   ├── types/          # TypeScript 类型
│   │   │   └── utils/          # 工具函数
│   │   ├── index.html
│   │   └── package.json
│   │
│   └── shared/                 # 共享类型和常量
│       ├── types.ts
│       └── constants.ts
│
├── package.json                # 根 package.json
├── electron-builder.yml        # Electron Builder 配置
├── tsconfig.json
└── vite.config.ts
```