import { useState } from 'react'
import type { ProcessedField } from '../types'

interface ArrayFieldProps {
  field: ProcessedField
  value: unknown[]
  onChange: (value: unknown[]) => void
}

/**
 * 获取数组项的摘要信息（用于折叠时显示）
 */
function getItemSummary(item: unknown, schema?: ProcessedField[]): string {
  if (typeof item !== 'object' || item === null) {
    return String(item)
  }

  const obj = item as Record<string, unknown>
  
  // 尝试找到有意义的标识字段
  const identifierFields = ['tag', 'name', 'title', 'id', 'protocol', 'type', 'key']
  for (const key of identifierFields) {
    if (obj[key] && typeof obj[key] === 'string') {
      return obj[key] as string
    }
  }

  // 使用 schema 中第一个有值的字段
  if (schema && schema.length > 0) {
    for (const field of schema) {
      const val = obj[field.key]
      if (val !== undefined && val !== null && val !== '') {
        if (typeof val === 'object') continue
        return `${field.title}: ${val}`
      }
    }
  }

  return '项目'
}

/**
 * 数组字段组件 - 支持添加、删除、拖拽排序、折叠
 */
export function ArrayField({ field, value, onChange }: ArrayFieldProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [collapsedItems, setCollapsedItems] = useState<Set<number>>(new Set())

  const items = value || []
  const itemType = field.itemType || 'string'
  const isObjectType = itemType === 'object' && field.itemSchema

  // 切换单个项的折叠状态
  const toggleCollapse = (index: number) => {
    setCollapsedItems((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(index)) {
        newSet.delete(index)
      } else {
        newSet.add(index)
      }
      return newSet
    })
  }

  // 添加新项
  const handleAdd = () => {
    let newItem: unknown
    if (itemType === 'object' && field.itemSchema) {
      newItem = createDefaultObject(field.itemSchema)
    } else if (itemType === 'number') {
      newItem = 0
    } else {
      newItem = ''
    }
    onChange([...items, newItem])
  }

  // 删除项
  const handleRemove = (index: number) => {
    const newItems = [...items]
    newItems.splice(index, 1)
    onChange(newItems)
    // 更新折叠状态
    setCollapsedItems((prev) => {
      const newSet = new Set<number>()
      prev.forEach((i) => {
        if (i < index) newSet.add(i)
        else if (i > index) newSet.add(i - 1)
      })
      return newSet
    })
  }

  // 更新项
  const handleItemChange = (index: number, newValue: unknown) => {
    const newItems = [...items]
    newItems[index] = newValue
    onChange(newItems)
  }

  // 拖拽开始
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDragIndex(index)
    e.dataTransfer.effectAllowed = 'move'
  }

  // 拖拽经过
  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverIndex(index)
  }

  // 拖拽放下
  const handleDrop = (index: number) => {
    if (dragIndex === null || dragIndex === index) {
      setDragIndex(null)
      setDragOverIndex(null)
      return
    }

    const newItems = [...items]
    const [draggedItem] = newItems.splice(dragIndex, 1)
    newItems.splice(index, 0, draggedItem)
    onChange(newItems)

    // 更新折叠状态
    setCollapsedItems((prev) => {
      const newSet = new Set<number>()
      prev.forEach((i) => {
        if (i === dragIndex) {
          newSet.add(index)
        } else if (dragIndex < index) {
          if (i > dragIndex && i <= index) newSet.add(i - 1)
          else newSet.add(i)
        } else {
          if (i >= index && i < dragIndex) newSet.add(i + 1)
          else newSet.add(i)
        }
      })
      return newSet
    })

    setDragIndex(null)
    setDragOverIndex(null)
  }

  // 拖拽结束
  const handleDragEnd = () => {
    setDragIndex(null)
    setDragOverIndex(null)
  }

  return (
    <div id={`section-${field.path}`} className="scroll-mt-6">
      <div className="flex items-center justify-between mb-2">
        <div>
          <label className="block text-sm font-medium">
            {field.title}
            {field.required && <span className="text-destructive ml-1">*</span>}
          </label>
          {field.description && (
            <p className="text-xs text-muted-foreground">{field.description}</p>
          )}
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center px-2.5 py-1.5 text-xs font-medium rounded bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <PlusIcon className="w-3.5 h-3.5 mr-1" />
          添加
        </button>
      </div>

      {items.length === 0 ? (
        <div className="border border-dashed border-border rounded-lg p-4 text-center text-sm text-muted-foreground">
          暂无数据，点击"添加"按钮添加项目
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item, index) => {
            const isCollapsed = collapsedItems.has(index)
            const summary = isObjectType ? getItemSummary(item, field.itemSchema) : String(item)

            return (
              <div
                key={index}
                draggable
                onDragStart={(e) => handleDragStart(e, index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDrop={() => handleDrop(index)}
                onDragEnd={handleDragEnd}
                className={`group border rounded-lg transition-all ${
                  dragOverIndex === index
                    ? 'border-primary bg-primary/5'
                    : 'border-border'
                } ${dragIndex === index ? 'opacity-50' : ''}`}
              >
                {/* 卡片头部 */}
                <div className="flex items-center gap-2 px-3 py-2 border-b border-border bg-muted/30">
                  {/* 拖拽手柄 */}
                  <div className="flex-shrink-0 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground">
                    <GripVerticalIcon className="w-4 h-4" />
                  </div>

                  {/* 折叠按钮（仅对象类型显示） */}
                  {isObjectType && (
                    <button
                      type="button"
                      onClick={() => toggleCollapse(index)}
                      className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                      title={isCollapsed ? '展开' : '折叠'}
                    >
                      <ChevronIcon className={`w-4 h-4 transition-transform ${isCollapsed ? '' : 'rotate-90'}`} />
                    </button>
                  )}

                  {/* 序号和摘要 */}
                  <div className="flex-1 min-w-0 flex items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground">#{index + 1}</span>
                    {isCollapsed && (
                      <span className="text-sm text-foreground truncate">{summary}</span>
                    )}
                  </div>

                  {/* 删除按钮 */}
                  <button
                    type="button"
                    onClick={() => handleRemove(index)}
                    className="p-1 rounded hover:bg-destructive/10 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                    title="删除"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>

                {/* 内容区域（可折叠） */}
                {!isCollapsed && (
                  <div className="p-3">
                    {isObjectType ? (
                      <ObjectItemEditor
                        schema={field.itemSchema!}
                        value={item as Record<string, unknown>}
                        onChange={(newValue) => handleItemChange(index, newValue)}
                      />
                    ) : (
                      <SimpleItemEditor
                        itemType={itemType}
                        value={item}
                        placeholder={field.placeholder}
                        onChange={(newValue) => handleItemChange(index, newValue)}
                      />
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/**
 * 简单类型项编辑器（字符串、数字）
 */
function SimpleItemEditor({
  itemType,
  value,
  placeholder,
  onChange,
}: {
  itemType: string
  value: unknown
  placeholder?: string
  onChange: (value: unknown) => void
}) {
  if (itemType === 'number') {
    return (
      <input
        type="number"
        value={(value as number) ?? ''}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : '')}
        placeholder={placeholder}
        className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      />
    )
  }

  return (
    <input
      type="text"
      value={(value as string) ?? ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
    />
  )
}

/**
 * 对象类型项编辑器
 */
function ObjectItemEditor({
  schema,
  value,
  onChange,
}: {
  schema: ProcessedField[]
  value: Record<string, unknown>
  onChange: (value: Record<string, unknown>) => void
}) {
  const objectValue = value || {}

  const handleFieldChange = (key: string, fieldValue: unknown) => {
    onChange({ ...objectValue, [key]: fieldValue })
  }

  return (
    <div className="space-y-3">
      {schema.map((field) => (
        <ObjectFieldRenderer
          key={field.key}
          field={field}
          value={objectValue[field.key]}
          onChange={(newValue) => handleFieldChange(field.key, newValue)}
        />
      ))}
    </div>
  )
}

/**
 * 对象内的字段渲染器（简化版）
 */
function ObjectFieldRenderer({
  field,
  value,
  onChange,
}: {
  field: ProcessedField
  value: unknown
  onChange: (value: unknown) => void
}) {
  const currentValue = value ?? field.defaultValue

  // 嵌套对象类型
  if (field.uiType === 'object') {
    const objectValue = (currentValue as Record<string, unknown>) || {}
    
    // 如果有子字段定义，使用子字段渲染
    if (field.children && field.children.length > 0) {
      return (
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground">
            {field.title}
            {field.description && (
              <span className="ml-2 text-muted-foreground/60 font-normal">
                {field.description}
              </span>
            )}
          </label>
          <div className="pl-3 border-l-2 border-muted space-y-2">
            {field.children.map((childField) => (
              <ObjectFieldRenderer
                key={childField.key}
                field={childField}
                value={objectValue[childField.key]}
                onChange={(newValue) => {
                  onChange({ ...objectValue, [childField.key]: newValue })
                }}
              />
            ))}
          </div>
        </div>
      )
    }
    
    // 如果没有子字段定义，使用 JSON 编辑器
    return (
      <div className="space-y-2">
        <label className="text-xs font-medium text-muted-foreground">
          {field.title}
          {field.description && (
            <span className="ml-2 text-muted-foreground/60 font-normal">
              {field.description}
            </span>
          )}
        </label>
        <textarea
          value={JSON.stringify(objectValue, null, 2)}
          onChange={(e) => {
            try {
              onChange(JSON.parse(e.target.value))
            } catch {
              // 忽略解析错误
            }
          }}
          rows={4}
          className="w-full px-2 py-1.5 border border-input rounded-md bg-background text-sm font-mono focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
    )
  }

  // 嵌套数组类型
  if (field.uiType === 'array') {
    const arrayValue = (currentValue as unknown[]) || []
    return (
      <div className="space-y-2">
        <label className="text-xs font-medium text-muted-foreground">
          {field.title}
          {field.description && (
            <span className="ml-2 text-muted-foreground/60 font-normal">
              {field.description}
            </span>
          )}
        </label>
        <div className="pl-3 border-l-2 border-muted">
          <NestedArrayField
            field={field}
            value={arrayValue}
            onChange={onChange}
          />
        </div>
      </div>
    )
  }

  // 选择类型
  if (field.uiType === 'select' && field.enum) {
    return (
      <div className="flex items-center gap-2">
        <label className="text-xs font-medium text-muted-foreground w-24 flex-shrink-0">
          {field.title}
        </label>
        <select
          value={String(currentValue ?? '')}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 px-2 py-1.5 border border-input rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">请选择...</option>
          {field.enum.map((val) => (
            <option key={String(val)} value={String(val)}>
              {field.enumLabels?.[String(val)] ?? String(val)}
            </option>
          ))}
        </select>
      </div>
    )
  }

  // 开关类型
  if (field.uiType === 'switch') {
    const checked = (currentValue as boolean) ?? false
    return (
      <div className="flex items-center gap-2">
        <label className="text-xs font-medium text-muted-foreground w-24 flex-shrink-0">
          {field.title}
        </label>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          onClick={() => onChange(!checked)}
          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
            checked ? 'bg-primary' : 'bg-muted'
          }`}
        >
          <span
            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-background transition-transform ${
              checked ? 'translate-x-5' : 'translate-x-1'
            }`}
          />
        </button>
      </div>
    )
  }

  // 数字类型
  if (field.uiType === 'number') {
    return (
      <div className="flex items-center gap-2">
        <label className="text-xs font-medium text-muted-foreground w-24 flex-shrink-0">
          {field.title}
        </label>
        <input
          type="number"
          value={(currentValue as number) ?? ''}
          onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
          placeholder={field.placeholder}
          min={field.min}
          max={field.max}
          className="flex-1 px-2 py-1.5 border border-input rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
    )
  }

  // 文本类型（默认）
  return (
    <div className="flex items-center gap-2">
      <label className="text-xs font-medium text-muted-foreground w-24 flex-shrink-0">
        {field.title}
      </label>
      <input
        type="text"
        value={(currentValue as string) ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder}
        className="flex-1 px-2 py-1.5 border border-input rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      />
    </div>
  )
}

/**
 * 嵌套数组字段组件（支持拖拽排序和折叠）
 */
function NestedArrayField({
  field,
  value,
  onChange,
}: {
  field: ProcessedField
  value: unknown[]
  onChange: (value: unknown[]) => void
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [collapsedItems, setCollapsedItems] = useState<Set<number>>(new Set())

  const items = value || []
  const itemType = field.itemType || 'string'
  const isObjectType = itemType === 'object' && field.itemSchema

  // 切换折叠状态
  const toggleCollapse = (index: number) => {
    setCollapsedItems((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(index)) {
        newSet.delete(index)
      } else {
        newSet.add(index)
      }
      return newSet
    })
  }

  const handleAdd = () => {
    let newItem: unknown
    if (itemType === 'object' && field.itemSchema) {
      newItem = createDefaultObject(field.itemSchema)
    } else if (itemType === 'number') {
      newItem = 0
    } else {
      newItem = ''
    }
    onChange([...items, newItem])
  }

  const handleRemove = (index: number) => {
    const newItems = [...items]
    newItems.splice(index, 1)
    onChange(newItems)
    // 更新折叠状态
    setCollapsedItems((prev) => {
      const newSet = new Set<number>()
      prev.forEach((i) => {
        if (i < index) newSet.add(i)
        else if (i > index) newSet.add(i - 1)
      })
      return newSet
    })
  }

  const handleItemChange = (index: number, newValue: unknown) => {
    const newItems = [...items]
    newItems[index] = newValue
    onChange(newItems)
  }

  // 拖拽开始
  const handleDragStart = (e: React.DragEvent, index: number) => {
    e.stopPropagation()
    setDragIndex(index)
    e.dataTransfer.effectAllowed = 'move'
  }

  // 拖拽经过
  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = 'move'
    setDragOverIndex(index)
  }

  // 拖拽放下
  const handleDrop = (e: React.DragEvent, index: number) => {
    e.stopPropagation()
    if (dragIndex === null || dragIndex === index) {
      setDragIndex(null)
      setDragOverIndex(null)
      return
    }

    const newItems = [...items]
    const [draggedItem] = newItems.splice(dragIndex, 1)
    newItems.splice(index, 0, draggedItem)
    onChange(newItems)

    // 更新折叠状态
    setCollapsedItems((prev) => {
      const newSet = new Set<number>()
      prev.forEach((i) => {
        if (i === dragIndex) {
          newSet.add(index)
        } else if (dragIndex < index) {
          if (i > dragIndex && i <= index) newSet.add(i - 1)
          else newSet.add(i)
        } else {
          if (i >= index && i < dragIndex) newSet.add(i + 1)
          else newSet.add(i)
        }
      })
      return newSet
    })

    setDragIndex(null)
    setDragOverIndex(null)
  }

  // 拖拽结束
  const handleDragEnd = () => {
    setDragIndex(null)
    setDragOverIndex(null)
  }

  return (
    <div className="space-y-1.5">
      {items.map((item, index) => {
        const isCollapsed = collapsedItems.has(index)
        const summary = isObjectType ? getItemSummary(item, field.itemSchema) : String(item)

        return (
          <div
            key={index}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragOver={(e) => handleDragOver(e, index)}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnd={handleDragEnd}
            className={`group border rounded-md transition-all ${
              dragOverIndex === index
                ? 'border-primary bg-primary/5'
                : 'border-border'
            } ${dragIndex === index ? 'opacity-50' : ''}`}
          >
            {/* 头部 */}
            <div className="flex items-center gap-1.5 px-2 py-1.5 bg-muted/30">
              {/* 拖拽手柄 */}
              <div className="flex-shrink-0 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground">
                <GripVerticalIcon className="w-3.5 h-3.5" />
              </div>

              {/* 折叠按钮（仅对象类型显示） */}
              {isObjectType && (
                <button
                  type="button"
                  onClick={() => toggleCollapse(index)}
                  className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  title={isCollapsed ? '展开' : '折叠'}
                >
                  <ChevronIcon className={`w-3 h-3 transition-transform ${isCollapsed ? '' : 'rotate-90'}`} />
                </button>
              )}

              {/* 序号和摘要 */}
              <div className="flex-1 min-w-0 flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">#{index + 1}</span>
                {isCollapsed && (
                  <span className="text-xs text-foreground truncate">{summary}</span>
                )}
              </div>

              {/* 删除按钮 */}
              <button
                type="button"
                onClick={() => handleRemove(index)}
                className="p-0.5 rounded hover:bg-destructive/10 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                title="删除"
              >
                <TrashIcon className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 内容区域（可折叠） */}
            {!isCollapsed && (
              <div className="px-2 py-2">
                {isObjectType ? (
                  <div className="space-y-2">
                    {field.itemSchema!.map((childField) => (
                      <ObjectFieldRenderer
                        key={childField.key}
                        field={childField}
                        value={(item as Record<string, unknown>)?.[childField.key]}
                        onChange={(newValue) => {
                          handleItemChange(index, {
                            ...(item as Record<string, unknown>),
                            [childField.key]: newValue,
                          })
                        }}
                      />
                    ))}
                  </div>
                ) : itemType === 'number' ? (
                  <input
                    type="number"
                    value={(item as number) ?? ''}
                    onChange={(e) => handleItemChange(index, e.target.value ? Number(e.target.value) : '')}
                    placeholder={field.placeholder}
                    className="w-full px-2 py-1.5 border border-input rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                ) : (
                  <input
                    type="text"
                    value={(item as string) ?? ''}
                    onChange={(e) => handleItemChange(index, e.target.value)}
                    placeholder={field.placeholder}
                    className="w-full px-2 py-1.5 border border-input rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                )}
              </div>
            )}
          </div>
        )
      })}
      <button
        type="button"
        onClick={handleAdd}
        className="inline-flex items-center px-2 py-1 text-xs font-medium rounded border border-dashed border-border hover:border-primary hover:text-primary"
      >
        <PlusIcon className="w-3 h-3 mr-1" />
        添加
      </button>
    </div>
  )
}

/**
 * 根据 schema 创建默认对象
 */
function createDefaultObject(schema: ProcessedField[]): Record<string, unknown> {
  const obj: Record<string, unknown> = {}
  for (const field of schema) {
    if (field.defaultValue !== undefined) {
      obj[field.key] = field.defaultValue
    } else if (field.uiType === 'switch') {
      obj[field.key] = false
    } else if (field.uiType === 'number') {
      obj[field.key] = 0
    } else {
      obj[field.key] = ''
    }
  }
  return obj
}

// Icons
function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
  )
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  )
}

function GripVerticalIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 6h.01M8 12h.01M8 18h.01M16 6h.01M16 12h.01M16 18h.01" />
    </svg>
  )
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
    </svg>
  )
}
