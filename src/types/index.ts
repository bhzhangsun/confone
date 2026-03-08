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

// ============================================================
// YAML Schema 定义 - 数据结构即 Schema
// ============================================================

/**
 * Schema 字段元信息 (以 _ 开头的特殊字段)
 */
export interface FieldMeta {
  _title?: string
  _description?: string
  _default?: unknown
  _required?: boolean
  _enum?: (string | number)[]
  _enumLabels?: Record<string, string>
  _min?: number
  _max?: number
  _pattern?: string
  _placeholder?: string
}

/**
 * Schema 节点
 */
export type SchemaNode = FieldMeta & {
  [key: string]: unknown
}

/**
 * 插件 Schema (YAML 格式)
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
  children?: ProcessedField[]
  // 数组类型专用
  itemType?: 'string' | 'number' | 'object'  // 数组项类型
  itemSchema?: ProcessedField[]              // 数组项为对象时的子字段 schema
}

// API 响应
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
}
