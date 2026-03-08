# ConfUI

可视化配置文件编辑器 - 通过 Schema 驱动的表单界面编辑各种配置文件。

## 功能特性

- 📝 **Schema 驱动** - 通过 YAML Schema 定义配置结构，自动生成表单
- 🎨 **现代 UI** - 基于 React + Tailwind CSS 的简洁界面
- 📂 **多格式支持** - 支持 JSON、YAML、TOML、INI 等配置格式
- 🔌 **插件系统** - 可扩展的插件架构，支持自定义配置类型
- 🖱️ **拖拽排序** - 数组项支持拖拽排序
- 📦 **折叠展开** - 复杂对象和数组支持折叠，便于浏览

## 快速开始

### 安装依赖

```bash
pnpm install
```

### 开发模式

```bash
pnpm dev
```

同时启动前端 (Vite) 和后端 (Express) 开发服务器。

### 构建

```bash
pnpm build
```

### 预览

```bash
pnpm preview
```

## 项目结构

```
confui/
├── src/                    # 前端源码
│   ├── components/         # React 组件
│   ├── utils/              # 工具函数
│   └── types/              # TypeScript 类型定义
├── server/                 # 后端服务
│   ├── services/           # 业务服务
│   ├── plugins/            # 插件目录（构建时复制到 dist）
│   │   ├── example/        # 示例插件
│   │   ├── xray/           # Xray 配置插件
│   │   └── nginx/          # Nginx 配置插件
│   └── index.ts            # 服务入口
└── public/                 # 静态资源
```

## 插件开发

插件用于定义特定配置类型的编辑界面。每个插件包含：

- `manifest.json` - 插件元信息
- `schema.yaml` - 配置结构定义

详细开发文档请参考 [server/plugins/PLUGIN_DEVELOPMENT.md](./server/plugins/PLUGIN_DEVELOPMENT.md)

### 创建新插件

```bash
mkdir server/plugins/my-plugin
```

**manifest.json**
```json
{
  "name": "my-plugin",
  "displayName": "我的插件",
  "version": "1.0.0",
  "description": "自定义配置编辑器",
  "configFormat": "json"
}
```

**schema.yaml**
```yaml
_title: 配置
_description: 配置描述

field1:
  _title: 字段1
  _type: string
  _default: ""
```

## 技术栈

### 前端
- React 18
- TypeScript
- Tailwind CSS
- Vite

### 后端
- Express
- TypeScript
- YAML/TOML/INI 解析器

## 脚本说明

| 命令 | 说明 |
|------|------|
| `pnpm dev` | 启动开发服务器（前端 + 后端）|
| `pnpm dev:client` | 仅启动前端开发服务器 |
| `pnpm dev:server` | 仅启动后端开发服务器 |
| `pnpm build` | 构建前端 + 后端（统一构建）|
| `pnpm build:client` | 仅构建前端 |
| `pnpm build:server` | 仅构建后端 |
| `pnpm start` | 启动生产服务器（托管前端静态文件）|
| `pnpm lint` | 代码检查 |

## 部署

### 构建产物

执行 `pnpm build` 后，`dist/` 目录包含：

```
dist/
├── public/              # 前端静态文件
│   ├── index.html
│   ├── assets/
│   └── vite.svg
└── server/              # 后端代码
    ├── index.js
    ├── routes/
    ├── services/
    ├── plugins/         # 插件目录（构建时自动复制）
    └── types/
```

### 启动生产服务

```bash
pnpm build
pnpm start
```

服务器会在 `http://localhost:3001` 启动，同时提供 API 和前端页面。

### 配置文件

配置数据存储在 `confui.json` 文件中，默认位于当前工作目录。可通过环境变量自定义存储位置。

### 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `PORT` | 3001 | 服务端口 |
| `NODE_ENV` | - | 设为 `production` 启用静态文件托管 |
| `CONFUI_DATA_DIR` | 用户家目录 | 配置文件 (`confui.json`) 存储目录 |

### 部署示例

```bash
# 构建
pnpm build

# 部署目录结构
deploy/
├── dist/               # 从构建产物复制
└── confui.json         # 配置数据（自动创建）

# 启动服务
cd deploy
NODE_ENV=production CONFONE_DATA_DIR=/path/to/data node dist/server/index.js
```

## License

MIT
