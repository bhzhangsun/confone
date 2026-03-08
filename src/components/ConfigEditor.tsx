import { useState, useEffect, useRef } from 'react'
import { Save, Play, FileText, Clock } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { SchemaForm } from './SchemaForm'
import { TableOfContents } from './TableOfContents'

export function ConfigEditor() {
  const {
    selectedConfig,
    configContent,
    schemaInfo,
    isLoading,
    saveConfig,
    applyConfig,
    updateContent,
    plugins,
  } = useApp()

  const [activeSection, setActiveSection] = useState<string>('')
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  // 监听滚动更新当前激活的 section
  useEffect(() => {
    if (!schemaInfo?.fields?.length) return

    const container = scrollContainerRef.current
    if (!container) return

    const handleScroll = () => {
      const sections = schemaInfo.fields.map(f => f.path)
      let currentSection = ''
      const containerRect = container.getBoundingClientRect()

      for (const path of sections) {
        const element = document.getElementById(`section-${path}`)
        if (element) {
          const rect = element.getBoundingClientRect()
          // 相对于容器顶部的位置
          const relativeTop = rect.top - containerRect.top
          if (relativeTop <= 100) {
            currentSection = path
          }
        }
      }

      setActiveSection(currentSection)
    }

    container.addEventListener('scroll', handleScroll)
    handleScroll() // 初始化
    return () => container.removeEventListener('scroll', handleScroll)
  }, [schemaInfo])

  if (!selectedConfig || !configContent || !schemaInfo) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        <div className="text-center">
          <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>选择一个配置开始编辑</p>
          <p className="text-sm mt-1">或点击右上角 + New 创建新配置</p>
        </div>
      </div>
    )
  }

  const plugin = plugins.find((p) => p.id === selectedConfig.pluginId)

  const handleSave = async () => {
    try {
      await saveConfig()
      alert('配置已保存')
    } catch (err) {
      alert('保存失败: ' + String(err))
    }
  }

  const handleApply = async () => {
    try {
      await saveConfig()
      await applyConfig()
      alert('配置已应用')
    } catch (err) {
      alert('应用失败: ' + String(err))
    }
  }

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Main Content */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto">
        <div className="py-6 px-8 lg:py-8 lg:px-12 max-w-3xl">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
              <span className="px-2 py-0.5 bg-muted rounded text-xs">
                {plugin?.name || selectedConfig.pluginId}
              </span>
              <span>•</span>
              <span className="truncate">{selectedConfig.filePath}</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight">{selectedConfig.name}</h1>
            {schemaInfo.description && (
              <p className="text-muted-foreground mt-2">{schemaInfo.description}</p>
            )}
            <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                更新于 {new Date(selectedConfig.updatedAt).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Schema Form */}
          <div className="mb-8">
            <SchemaForm
              fields={schemaInfo.fields}
              values={configContent}
              onChange={updateContent}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-border">
            <button
              onClick={handleSave}
              disabled={isLoading}
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-md border border-input bg-background hover:bg-accent disabled:opacity-50"
            >
              <Save className="mr-2 h-4 w-4" />
              保存
            </button>
            <button
              onClick={handleApply}
              disabled={isLoading}
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              <Play className="mr-2 h-4 w-4" />
              保存并应用
            </button>
          </div>
        </div>
      </div>

      {/* Right Sidebar - TOC */}
      <aside className="hidden xl:block w-56 shrink-0 border-l border-border overflow-y-auto">
        <div className="p-6">
          <TableOfContents 
            fields={schemaInfo.fields}
            activeId={activeSection}
            scrollContainerRef={scrollContainerRef}
          />
        </div>
      </aside>
    </div>
  )
}
