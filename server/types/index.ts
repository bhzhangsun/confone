// 插件命令钩子
export interface PluginCommands {
  toYaml?: string      // 将用户配置文件转为 YAML 中间表示的命令
  fromYaml?: string    // 将 YAML 中间表示转为用户配置文件的命令
  validate?: string    // 验证配置的命令
  reload?: string      // 重新加载配置的命令
  [key: string]: string | undefined  // 支持自定义命令
}

// 插件清单
export interface PluginManifest {
  id: string
  name: string
  version: string
  description: string
  configFormat: ConfigFormat
  icon?: string
  commands?: PluginCommands  // 生命周期命令钩子
}

// 支持的用户配置文件格式
// 内置支持: json, yaml, toml, ini
// 插件支持: nginx, xml, 或其他自定义格式
export type ConfigFormat = 'json' | 'yaml' | 'toml' | 'ini' | 'nginx' | 'xml' | string

// 内置支持的格式列表
export const BUILTIN_FORMATS = ['json', 'yaml', 'toml', 'ini'] as const
export type BuiltinFormat = typeof BUILTIN_FORMATS[number]

// 已管理的配置项
export interface ManagedConfig {
  id: string
  name: string
  pluginId: string
  filePath: string
  createdAt: string
  updatedAt: string
}

// 服务配置文件
export interface Settings {
  configs: ManagedConfig[]
}

// ============================================================
// YAML Schema 定义 - 数据结构即 Schema
// ============================================================

/**
 * Schema 字段元信息 (以 _ 开头的特殊字段)
 * UI 类型由数据类型自动推断
 */
export interface FieldMeta {
  _title?: string              // 显示标题
  _description?: string        // 描述说明
  _default?: unknown           // 默认值
  _required?: boolean          // 是否必填
  _enum?: (string | number)[]  // 枚举值列表 → 推断为 select
  _enumLabels?: Record<string, string>  // 枚举值的显示标签
  _min?: number                // 最小值 (number 类型)
  _max?: number                // 最大值 (number 类型)
  _pattern?: string            // 正则验证 (string 类型)
  _placeholder?: string        // 输入占位符
}

/**
 * Schema 节点 - 可以是值或包含子字段的对象
 * 元信息字段以 _ 开头，数据字段不以 _ 开头
 */
export type SchemaNode = FieldMeta & {
  [key: string]: unknown  // 子字段或元信息
}

/**
 * 插件 Schema (YAML 格式)
 * 
 * 示例:
 * ```yaml
 * _title: Nginx Configuration
 * _description: Nginx 服务器配置
 * 
 * worker_processes:
 *   _title: Worker 进程数
 *   _enum: [auto, 1, 2, 4, 8]
 *   _default: auto
 * 
 * events:
 *   _title: 事件模块
 *   worker_connections:
 *     _title: 最大连接数
 *     _default: 1024
 * ```
 */
export interface PluginSchema extends SchemaNode {
  _title: string
  _description?: string
}

/**
 * 推断的 UI 类型
 */
export type InferredUIType = 'text' | 'number' | 'switch' | 'select' | 'array' | 'object'

/**
 * 处理后的字段信息 (供前端渲染)
 */
export interface ProcessedField {
  key: string
  path: string
  uiType: InferredUIType
  title: string
  description?: string
  defaultValue?: unknown
  required?: boolean
  enum?: (string | number)[]
  enumLabels?: Record<string, string>
  min?: number
  max?: number
  pattern?: string
  placeholder?: string
  children?: ProcessedField[]  // 嵌套字段
}

// API 响应
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

// 创建配置请求
export interface CreateConfigRequest {
  name: string
  pluginId: string
  filePath: string
}

// 更新配置请求
export interface UpdateConfigRequest {
  name?: string
  content: Record<string, unknown>
}
