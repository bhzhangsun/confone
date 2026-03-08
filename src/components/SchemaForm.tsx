import type { ProcessedField } from '../types'
import { ArrayField } from './ArrayField'

interface SchemaFormProps {
  fields: ProcessedField[]
  values: Record<string, unknown>
  onChange: (values: Record<string, unknown>) => void
}

export function SchemaForm({ fields, values, onChange }: SchemaFormProps) {
  const handleChange = (key: string, value: unknown) => {
    // 保留其他字段，只更新当前字段
    const newValues = { ...values }
    newValues[key] = value
    onChange(newValues)
  }

  return (
    <div className="space-y-6">
      {fields.map((field) => (
        <FieldRenderer
          key={field.key}
          field={field}
          value={values?.[field.key]}
          onChange={(value) => handleChange(field.key, value)}
        />
      ))}
    </div>
  )
}

interface FieldRendererProps {
  field: ProcessedField
  value: unknown
  onChange: (value: unknown) => void
}

function FieldRenderer({ field, value, onChange }: FieldRendererProps) {
  const inputId = `field-${field.path}`
  const currentValue = value ?? field.defaultValue

  // 对象类型 - 嵌套表单
  if (field.uiType === 'object') {
    // 确保 objectValue 是一个对象，保留已有的值
    const objectValue = (value as Record<string, unknown>) || {}
    
    // 如果有子字段定义，使用嵌套表单
    if (field.children && field.children.length > 0) {
      return (
        <div id={`section-${field.path}`} className="border border-border rounded-lg p-4 scroll-mt-6">
          <h3 className="text-base font-semibold mb-1">{field.title}</h3>
          {field.description && (
            <p className="text-sm text-muted-foreground mb-4">{field.description}</p>
          )}
          <SchemaForm
            fields={field.children}
            values={objectValue}
            onChange={(newChildValues) => {
              // 合并子对象的更改，而不是直接替换
              onChange({ ...objectValue, ...newChildValues })
            }}
          />
        </div>
      )
    }
    
    // 如果没有子字段定义，使用 JSON 编辑器
    return (
      <div id={`section-${field.path}`} className="scroll-mt-6">
        <label className="block text-sm font-medium mb-1.5">
          {field.title}
          {field.required && <span className="text-destructive ml-1">*</span>}
        </label>
        {field.description && (
          <p className="text-xs text-muted-foreground mb-1.5">{field.description}</p>
        )}
        <textarea
          value={JSON.stringify(objectValue, null, 2)}
          onChange={(e) => {
            try {
              onChange(JSON.parse(e.target.value))
            } catch {
              // 忽略解析错误
            }
          }}
          rows={6}
          className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm font-mono focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
    )
  }

  // 选择类型 (有 enum)
  if (field.uiType === 'select' && field.enum) {
    return (
      <div id={`section-${field.path}`} className="scroll-mt-6">
        <label htmlFor={inputId} className="block text-sm font-medium mb-1.5">
          {field.title}
          {field.required && <span className="text-destructive ml-1">*</span>}
        </label>
        {field.description && (
          <p className="text-xs text-muted-foreground mb-1.5">{field.description}</p>
        )}
        <select
          id={inputId}
          value={String(currentValue ?? '')}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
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

  // 开关类型 (boolean)
  if (field.uiType === 'switch') {
    const checked = (currentValue as boolean) ?? false
    return (
      <div id={`section-${field.path}`} className="flex items-center justify-between scroll-mt-6">
        <div>
          <label htmlFor={inputId} className="text-sm font-medium">
            {field.title}
            {field.required && <span className="text-destructive ml-1">*</span>}
          </label>
          {field.description && (
            <p className="text-xs text-muted-foreground">{field.description}</p>
          )}
        </div>
        <button
          id={inputId}
          type="button"
          role="switch"
          aria-checked={checked}
          onClick={() => onChange(!checked)}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            checked ? 'bg-primary' : 'bg-muted'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-background transition-transform ${
              checked ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>
    )
  }

  // 数字类型
  if (field.uiType === 'number') {
    return (
      <div id={`section-${field.path}`} className="scroll-mt-6">
        <label htmlFor={inputId} className="block text-sm font-medium mb-1.5">
          {field.title}
          {field.required && <span className="text-destructive ml-1">*</span>}
        </label>
        {field.description && (
          <p className="text-xs text-muted-foreground mb-1.5">{field.description}</p>
        )}
        <input
          id={inputId}
          type="number"
          value={(currentValue as number) ?? ''}
          onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
          placeholder={field.placeholder ?? String(field.defaultValue ?? '')}
          min={field.min}
          max={field.max}
          className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
    )
  }

  // 数组类型
  if (field.uiType === 'array') {
    const arrayValue = (currentValue as unknown[]) || []
    return (
      <ArrayField
        field={field}
        value={arrayValue}
        onChange={onChange}
      />
    )
  }

  // 文本类型 (默认)
  return (
    <div id={`section-${field.path}`} className="scroll-mt-6">
      <label htmlFor={inputId} className="block text-sm font-medium mb-1.5">
        {field.title}
        {field.required && <span className="text-destructive ml-1">*</span>}
      </label>
      {field.description && (
        <p className="text-xs text-muted-foreground mb-1.5">{field.description}</p>
      )}
      <input
        id={inputId}
        type="text"
        value={(currentValue as string) ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder ?? String(field.defaultValue ?? '')}
        pattern={field.pattern}
        className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      />
    </div>
  )
}
