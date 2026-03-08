# Plugin 开发文档

本文档介绍如何为 Config Editor 开发配置插件。

## 目录结构

每个插件是 `plugins/` 目录下的一个子目录，包含以下文件：

```
plugins/
└── your-plugin/
    ├── manifest.json      # 必需 - 插件清单
    ├── schema.yaml        # 必需 - 配置结构定义
    ├── commands/          # 可选 - 自定义命令脚本
    │   ├── validate.sh
    │   └── reload.sh
    └── docs/              # 可选 - 插件文档
        └── README.md
```

## manifest.json

插件清单文件，定义插件的基本信息。

### 完整字段说明

```json
{
  "id": "your-plugin",
  "name": "Your Plugin Name",
  "version": "1.0.0",
  "description": "插件描述",
  "configFormat": "json",
  "icon": "file-json",
  "commands": {
    "validate": "命令",
    "reload": "命令"
  }
}
```

| 字段 | 类型 | 必需 | 说明 |
|------|------|------|------|
| `id` | string | ✅ | 插件唯一标识，使用小写字母和连字符 |
| `name` | string | ✅ | 插件显示名称 |
| `version` | string | ✅ | 版本号，遵循 semver |
| `description` | string | ✅ | 插件描述 |
| `configFormat` | string | ✅ | 配置文件格式：`json`、`yaml`、`toml`、`ini`、`nginx`、`xml` |
| `icon` | string | ❌ | 图标名称（来自 lucide-react） |
| `commands` | object | ❌ | 命令钩子配置 |

### commands 钩子

| 命令 | 说明 |
|------|------|
| `validate` | 验证配置文件，可用 `${configPath}` 变量 |
| `reload` | 重载服务配置 |
| `toYaml` | 将配置转为 YAML 中间格式（自定义格式用） |
| `fromYaml` | 将 YAML 转为配置（自定义格式用） |

---

## schema.yaml

Schema 文件定义配置的结构，系统会根据 Schema 自动生成表单 UI。

### 设计原则

**数据结构即 Schema** —— Schema 的层级结构直接对应配置文件的数据结构，元信息通过 `_` 前缀字段添加。

### 元信息字段（以 `_` 开头）

| 字段 | 类型 | 说明 |
|------|------|------|
| `_title` | string | 显示标题 |
| `_description` | string | 字段描述 |
| `_type` | string | 显式指定类型：`string`、`number`、`boolean`、`object`、`array` |
| `_default` | any | 默认值 |
| `_required` | boolean | 是否必填 |
| `_enum` | array | 枚举值列表，会渲染为下拉选择框 |
| `_enumLabels` | object | 枚举值的显示标签 |
| `_min` | number | 数值最小值 |
| `_max` | number | 数值最大值 |
| `_pattern` | string | 正则校验模式 |
| `_placeholder` | string | 输入框占位文本 |
| `_itemType` | string | 数组项类型：`string`、`number`、`object` |
| `_itemSchema` | object | 数组项为对象时的子结构定义 |

### UI 类型自动推断规则

系统按以下优先级推断字段的 UI 类型：

1. **显式 `_type`**：如果指定了 `_type`，直接使用
2. **枚举 `_enum`**：有枚举值则渲染为 **下拉选择框**
3. **默认值类型**：
   - `boolean` → **开关**
   - `number` → **数字输入框**
   - `array` → **数组编辑器**
4. **有子字段**：检测到非 `_` 前缀的子字段 → **嵌套表单**
5. **兜底**：**文本输入框**

---

## Schema 编写示例

### 1. 基础字段

```yaml
# 根级元信息
_title: 应用配置
_description: 应用的基本配置项

# 文本字段
name:
  _title: 应用名称
  _description: 应用的显示名称
  _default: "My App"
  _placeholder: 请输入名称

# 数字字段
port:
  _title: 端口号
  _type: number
  _default: 3000
  _min: 1
  _max: 65535

# 布尔字段（开关）
debug:
  _title: 调试模式
  _type: boolean
  _default: false
```

### 2. 枚举选择

```yaml
# 简单枚举
level:
  _title: 日志级别
  _enum: [debug, info, warn, error]
  _default: info

# 带标签的枚举
environment:
  _title: 运行环境
  _enum: [development, staging, production]
  _default: development
  _enumLabels:
    development: 开发环境
    staging: 测试环境
    production: 生产环境
```

### 3. 嵌套对象

```yaml
database:
  _title: 数据库配置
  _description: 数据库连接设置
  
  host:
    _title: 主机地址
    _default: localhost
  
  port:
    _title: 端口
    _type: number
    _default: 5432
  
  credentials:
    _title: 认证信息
    
    username:
      _title: 用户名
      _default: admin
    
    password:
      _title: 密码
      _default: ""
```

生成的数据结构：

```json
{
  "database": {
    "host": "localhost",
    "port": 5432,
    "credentials": {
      "username": "admin",
      "password": ""
    }
  }
}
```

### 4. 简单数组

```yaml
# 字符串数组
tags:
  _title: 标签列表
  _type: array
  _itemType: string
  _default:
    - tag1
    - tag2
  _placeholder: 输入标签

# 数字数组
ports:
  _title: 端口列表
  _type: array
  _itemType: number
  _default:
    - 80
    - 443
```

### 5. 对象数组（复杂场景）

```yaml
servers:
  _title: 服务器列表
  _description: 配置多个服务器
  _type: array
  _itemType: object
  _default:
    - name: server1
      host: 192.168.1.1
      port: 8080
      enabled: true
  _itemSchema:
    name:
      _title: 服务器名称
      _type: string
      _default: ""
    
    host:
      _title: 主机地址
      _type: string
      _default: 127.0.0.1
    
    port:
      _title: 端口
      _type: number
      _default: 8080
      _min: 1
      _max: 65535
    
    enabled:
      _title: 启用
      _type: boolean
      _default: true
```

### 6. 深层嵌套（数组内嵌套数组）

```yaml
clusters:
  _title: 集群配置
  _type: array
  _itemType: object
  _itemSchema:
    name:
      _title: 集群名称
      _type: string
    
    nodes:
      _title: 节点列表
      _type: array
      _itemType: object
      _itemSchema:
        address:
          _title: 地址
          _type: string
        
        role:
          _title: 角色
          _enum: [master, worker]
          _default: worker
```

---

## 完整示例：Xray 配置插件

### manifest.json

```json
{
  "id": "xray",
  "name": "Xray Config",
  "version": "1.0.0",
  "description": "Xray 代理配置插件",
  "configFormat": "json",
  "icon": "shield",
  "commands": {
    "validate": "xray run -test -c ${configPath}",
    "reload": "systemctl restart xray"
  }
}
```

### schema.yaml

```yaml
_title: Xray 配置
_description: Xray 代理服务器配置

# 日志配置（嵌套对象）
log:
  _title: 日志配置
  
  loglevel:
    _title: 日志级别
    _enum: [debug, info, warning, error, none]
    _default: warning
  
  access:
    _title: 访问日志路径
    _default: ""
    _placeholder: /var/log/xray/access.log

# DNS 配置（包含简单数组）
dns:
  _title: DNS 配置
  
  servers:
    _title: DNS 服务器
    _type: array
    _itemType: string
    _default:
      - 8.8.8.8
      - 1.1.1.1

# 入站配置（对象数组）
inbounds:
  _title: 入站配置
  _type: array
  _itemType: object
  _default:
    - tag: socks-in
      protocol: socks
      listen: 127.0.0.1
      port: 1080
      settings:
        auth: noauth
        udp: true
  _itemSchema:
    tag:
      _title: 标签
      _type: string
      _default: socks-in
    
    protocol:
      _title: 协议
      _enum: [socks, http, vmess, vless, trojan, shadowsocks]
      _default: socks
    
    listen:
      _title: 监听地址
      _default: 127.0.0.1
    
    port:
      _title: 端口
      _type: number
      _default: 1080
      _min: 1
      _max: 65535
    
    # 嵌套对象
    settings:
      _title: 协议设置
      _type: object
      
      auth:
        _title: 认证方式
        _enum: [noauth, password]
        _default: noauth
      
      udp:
        _title: 启用 UDP
        _type: boolean
        _default: true
```

---

## 最佳实践

### 1. 命名规范

- 插件 ID：小写字母 + 连字符，如 `my-plugin`
- 字段 key：使用原配置文件中的字段名，保持一致性
- `_title`：简洁的中文名称
- `_description`：详细说明，可包含注意事项

### 2. 默认值

- 总是提供合理的 `_default` 值
- 数组类型提供示例数据，帮助用户理解结构
- 敏感字段（如密码）默认值设为空字符串

### 3. 类型声明

```yaml
# ✅ 推荐：明确声明类型
port:
  _title: 端口
  _type: number
  _default: 8080

# ⚠️ 依赖推断：也可以，但不够明确
port:
  _title: 端口
  _default: 8080  # 会根据数字推断为 number
```

### 4. 枚举值

```yaml
# ✅ 推荐：提供 enumLabels 改善用户体验
status:
  _title: 状态
  _enum: [active, inactive, pending]
  _enumLabels:
    active: 激活
    inactive: 停用
    pending: 待定
```

### 5. 数组字段

```yaml
# ✅ 始终声明 _itemType
items:
  _type: array
  _itemType: string  # 或 number、object

# ✅ 对象数组必须提供 _itemSchema
users:
  _type: array
  _itemType: object
  _itemSchema:
    name:
      _title: 名称
    email:
      _title: 邮箱
```

### 6. 深层嵌套

对于复杂的嵌套结构，建议：

- 保持层级不超过 4 层
- 为每层对象添加清晰的 `_title` 和 `_description`
- 合理使用数组来组织同类配置

---

## UI 渲染效果

| Schema 配置 | 渲染组件 |
|-------------|----------|
| `_type: string` / 无特殊声明 | 文本输入框 |
| `_type: number` / `_default: 123` | 数字输入框 |
| `_type: boolean` / `_default: true` | 开关 |
| `_enum: [...]` | 下拉选择框 |
| `_type: object` / 有子字段 | 嵌套表单卡片 |
| `_type: array` | 数组编辑器（支持拖拽排序、折叠） |

---

## 常见问题

### Q: 如何支持自定义配置格式？

在 `manifest.json` 中配置 `commands.toYaml` 和 `commands.fromYaml` 命令，实现格式转换。

### Q: 枚举值可以是数字吗？

可以。`_enum` 支持字符串和数字混合：

```yaml
priority:
  _enum: [1, 2, 3]
  _enumLabels:
    1: 高
    2: 中
    3: 低
```

### Q: 如何实现条件字段（根据其他字段值显示/隐藏）？

当前版本暂不支持条件字段，所有字段都会显示。

### Q: 数组项如何显示有意义的标题？

系统会自动从数组项中查找标识字段（`tag`、`name`、`title`、`id`、`protocol`、`type`、`key`）作为折叠时的显示标题。

---

## 文件模板

快速创建新插件：

```bash
mkdir plugins/my-plugin
cd plugins/my-plugin
```

**manifest.json**

```json
{
  "id": "my-plugin",
  "name": "My Plugin",
  "version": "1.0.0",
  "description": "插件描述",
  "configFormat": "json"
}
```

**schema.yaml**

```yaml
_title: 配置标题
_description: 配置描述

field1:
  _title: 字段1
  _default: ""

field2:
  _title: 字段2
  _type: number
  _default: 0
```
