import type { PluginSchema, SchemaNode, InferredUIType, ProcessedField } from '../types'

/**
 * Schema 工具类 - 处理 YAML Schema 的解析和 UI 类型推断
 */

/**
 * 判断是否为元信息字段 (以 _ 开头)
 */
function isMetaField(key: string): boolean {
  return key.startsWith('_')
}

/**
 * 根据值和元信息推断 UI 类型
 */
function inferUIType(node: SchemaNode): InferredUIType {
  // 显式指定了 _type
  const explicitType = node._type as string | undefined
  if (explicitType === 'array') {
    return 'array'
  }
  if (explicitType === 'boolean') {
    return 'switch'
  }
  if (explicitType === 'number') {
    return 'number'
  }
  if (explicitType === 'object') {
    return 'object'
  }

  // 有 _enum → select
  if (node._enum && Array.isArray(node._enum)) {
    return 'select'
  }

  // 根据默认值类型推断
  const defaultValue = node._default

  if (typeof defaultValue === 'boolean') {
    return 'switch'
  }

  if (typeof defaultValue === 'number') {
    return 'number'
  }

  if (Array.isArray(defaultValue)) {
    return 'array'
  }

  // 检查是否有非元信息的子字段 → object
  const childKeys = Object.keys(node).filter(k => !isMetaField(k))
  if (childKeys.length > 0) {
    return 'object'
  }

  // 默认为 text
  return 'text'
}

/**
 * 处理 Schema 节点，生成 ProcessedField
 */
function processNode(
  key: string,
  node: unknown,
  parentPath: string = ''
): ProcessedField | null {
  // 忽略元信息字段
  if (isMetaField(key)) {
    return null
  }

  const path = parentPath ? `${parentPath}.${key}` : key
  const schemaNode = node as SchemaNode

  // 如果不是对象，当作简单值处理
  if (typeof node !== 'object' || node === null) {
    return {
      key,
      path,
      uiType: inferUITypeFromValue(node),
      title: key,
      defaultValue: node,
    }
  }

  const uiType = inferUIType(schemaNode)

  const field: ProcessedField = {
    key,
    path,
    uiType,
    title: schemaNode._title || key,
    description: schemaNode._description,
    defaultValue: schemaNode._default,
    required: schemaNode._required,
    enum: schemaNode._enum,
    enumLabels: schemaNode._enumLabels,
    min: schemaNode._min,
    max: schemaNode._max,
    pattern: schemaNode._pattern,
    placeholder: schemaNode._placeholder,
  }

  // 如果是 object 类型，递归处理子字段
  if (uiType === 'object') {
    field.children = []
    for (const [childKey, childNode] of Object.entries(schemaNode)) {
      const childField = processNode(childKey, childNode, path)
      if (childField) {
        field.children.push(childField)
      }
    }
  }

  // 如果是 array 类型，处理数组项的类型和 schema
  if (uiType === 'array') {
    // 获取数组项类型
    const itemType = schemaNode._itemType as 'string' | 'number' | 'object' | undefined
    field.itemType = itemType || 'string'

    // 如果是对象数组，处理 _itemSchema
    if (field.itemType === 'object' && schemaNode._itemSchema) {
      const itemSchemaNode = schemaNode._itemSchema as SchemaNode
      field.itemSchema = []
      for (const [childKey, childNode] of Object.entries(itemSchemaNode)) {
        const childField = processNode(childKey, childNode, `${path}[]`)
        if (childField) {
          field.itemSchema.push(childField)
        }
      }
    }
  }

  return field
}

/**
 * 根据值类型推断 UI 类型
 */
function inferUITypeFromValue(value: unknown): InferredUIType {
  if (typeof value === 'boolean') return 'switch'
  if (typeof value === 'number') return 'number'
  if (Array.isArray(value)) return 'array'
  if (typeof value === 'object' && value !== null) return 'object'
  return 'text'
}

/**
 * 处理整个 Schema，生成 ProcessedField 数组
 */
export function processSchema(schema: PluginSchema): ProcessedField[] {
  const fields: ProcessedField[] = []

  for (const [key, node] of Object.entries(schema)) {
    const field = processNode(key, node)
    if (field) {
      fields.push(field)
    }
  }

  return fields
}

/**
 * 获取 Schema 的标题
 */
export function getSchemaTitle(schema: PluginSchema): string {
  return schema._title
}

/**
 * 获取 Schema 的描述
 */
export function getSchemaDescription(schema: PluginSchema): string | undefined {
  return schema._description
}

/**
 * 从配置值中提取与 Schema 对应的字段值
 * 用于将 config data 映射到表单值
 */
export function extractValues(
  schema: PluginSchema,
  data: Record<string, unknown>
): Record<string, unknown> {
  const result: Record<string, unknown> = {}

  for (const [key, node] of Object.entries(schema)) {
    if (isMetaField(key)) continue

    if (key in data) {
      result[key] = data[key]
    } else {
      // 使用默认值
      const schemaNode = node as SchemaNode
      if (schemaNode._default !== undefined) {
        result[key] = schemaNode._default
      }
    }
  }

  return result
}

/**
 * 从 Schema 生成默认值对象
 * 递归遍历 Schema，提取所有 _default 值并构建嵌套结构
 */
export function generateDefaults(schema: PluginSchema): Record<string, unknown> {
  const defaults: Record<string, unknown> = {}

  function extractDefaults(node: SchemaNode, target: Record<string, unknown>) {
    for (const [key, value] of Object.entries(node)) {
      // 跳过元信息字段
      if (isMetaField(key)) continue

      const childNode = value as SchemaNode
      
      if (typeof childNode === 'object' && childNode !== null) {
        // 检查是否有非元信息的子字段（即嵌套对象）
        const childDataKeys = Object.keys(childNode).filter(k => !isMetaField(k))
        
        if (childDataKeys.length > 0) {
          // 有子数据字段，递归处理
          target[key] = {}
          extractDefaults(childNode, target[key] as Record<string, unknown>)
        } else if (childNode._default !== undefined) {
          // 叶子节点（只有元信息），使用默认值
          target[key] = childNode._default
        }
        // 如果既没有子字段也没有默认值，不添加到结果中
      } else {
        // 直接是原始值（非对象）
        target[key] = value
      }
    }
  }

  extractDefaults(schema, defaults)
  return defaults
}
