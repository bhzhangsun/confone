import { useState } from 'react'
import { X } from 'lucide-react'
import { useApp } from '../context/AppContext'

export function NewConfigDialog() {
  const { isNewDialogOpen, plugins, createConfig, dispatch, isLoading } = useApp()
  const [name, setName] = useState('')
  const [pluginId, setPluginId] = useState('')
  const [filePath, setFilePath] = useState('')
  const [error, setError] = useState('')

  if (!isNewDialogOpen) return null

  const handleClose = () => {
    dispatch({ type: 'CLOSE_NEW_DIALOG' })
    setName('')
    setPluginId('')
    setFilePath('')
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!name.trim()) {
      setError('请输入配置名称')
      return
    }
    if (!pluginId) {
      setError('请选择配置类型')
      return
    }
    if (!filePath.trim()) {
      setError('请输入配置文件路径')
      return
    }

    try {
      await createConfig({ name: name.trim(), pluginId, filePath: filePath.trim() })
      handleClose()
    } catch (err) {
      setError(String(err))
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={handleClose} />
      
      {/* Dialog */}
      <div className="relative bg-background rounded-lg shadow-lg w-full max-w-md mx-4 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">新建配置</h2>
          <button
            onClick={handleClose}
            className="p-1 hover:bg-accent rounded-md"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 配置名称 */}
          <div>
            <label className="block text-sm font-medium mb-1.5">
              配置名称
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：My App Config"
              className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          {/* 配置类型 */}
          <div>
            <label className="block text-sm font-medium mb-1.5">
              配置类型
            </label>
            <select
              value={pluginId}
              onChange={(e) => setPluginId(e.target.value)}
              className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">选择插件类型...</option>
              {plugins.map((plugin) => (
                <option key={plugin.id} value={plugin.id}>
                  {plugin.name} - {plugin.description}
                </option>
              ))}
            </select>
          </div>

          {/* 文件路径 */}
          <div>
            <label className="block text-sm font-medium mb-1.5">
              配置文件路径
            </label>
            <input
              type="text"
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
              placeholder="例如：/path/to/config.json"
              className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <p className="text-xs text-muted-foreground mt-1">
              如果文件不存在，将自动创建
            </p>
          </div>

          {/* Error */}
          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm font-medium rounded-md hover:bg-accent"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {isLoading ? '创建中...' : '创建'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
