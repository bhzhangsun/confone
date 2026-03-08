import { FileJson, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'

export function Sidebar() {
  const { configs, selectedConfigId, selectConfig, deleteConfig, plugins } = useApp()

  const getPluginName = (pluginId: string) => {
    const plugin = plugins.find((p) => p.id === pluginId)
    return plugin?.name || pluginId
  }

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    if (confirm('确定要删除此配置吗？')) {
      await deleteConfig(id)
    }
  }

  return (
    <aside className="relative hidden w-[220px] lg:w-[240px] shrink-0 md:block border-r border-border">
      <div className="h-full overflow-y-auto py-6 px-6 lg:py-8 lg:px-8">
        <div className="w-full">
          <div className="pb-4">
            <h4 className="mb-1 rounded-md px-2 py-1 text-sm font-normal text-muted-foreground/70">
              Configs
            </h4>
            <div className="grid grid-flow-row auto-rows-max text-sm">
              {configs.length === 0 ? (
                <p className="px-2 py-4 text-muted-foreground text-center">
                  暂无配置，点击右上角 + New 创建
                </p>
              ) : (
                configs.map((config) => (
                  <div
                    key={config.id}
                    onClick={() => selectConfig(config.id)}
                    className={`group flex w-full items-center justify-between rounded-md px-2 py-1.5 cursor-pointer ${
                      selectedConfigId === config.id
                        ? 'font-medium text-foreground bg-accent'
                        : 'font-medium text-foreground/80 hover:bg-accent/50'
                    }`}
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      <FileJson className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="overflow-hidden">
                        <div className="truncate">{config.name}</div>
                        <div className="text-xs text-muted-foreground truncate">
                          {getPluginName(config.pluginId)}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={(e) => handleDelete(e, config.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 rounded text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}
