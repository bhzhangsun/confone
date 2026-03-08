import { createContext, useContext, useReducer, useEffect, ReactNode, useCallback } from 'react'
import type { ManagedConfig, PluginManifest, PluginSchema, ProcessedField } from '../types'
import { configApi, pluginApi } from '../services/api'
import { processSchema, getSchemaTitle, getSchemaDescription, generateDefaults } from '../utils/schemaUtils'

/**
 * 深度合并对象，source 的值覆盖 target
 */
function deepMerge(
  target: Record<string, unknown>,
  source: Record<string, unknown>
): Record<string, unknown> {
  const result = { ...target }
  
  for (const key of Object.keys(source)) {
    const sourceValue = source[key]
    const targetValue = result[key]
    
    if (
      sourceValue !== null &&
      typeof sourceValue === 'object' &&
      !Array.isArray(sourceValue) &&
      targetValue !== null &&
      typeof targetValue === 'object' &&
      !Array.isArray(targetValue)
    ) {
      // 两者都是对象，递归合并
      result[key] = deepMerge(
        targetValue as Record<string, unknown>,
        sourceValue as Record<string, unknown>
      )
    } else if (sourceValue !== undefined) {
      // source 有值，覆盖
      result[key] = sourceValue
    }
  }
  
  return result
}

interface SchemaInfo {
  title: string
  description?: string
  fields: ProcessedField[]
  raw: PluginSchema
}

interface AppState {
  configs: ManagedConfig[]
  plugins: PluginManifest[]
  selectedConfigId: string | null
  selectedConfig: ManagedConfig | null
  configContent: Record<string, unknown> | null
  schemaInfo: SchemaInfo | null
  isLoading: boolean
  error: string | null
  isNewDialogOpen: boolean
}

type AppAction =
  | { type: 'SET_CONFIGS'; payload: ManagedConfig[] }
  | { type: 'SET_PLUGINS'; payload: PluginManifest[] }
  | { type: 'SELECT_CONFIG'; payload: string | null }
  | { type: 'SET_CONFIG_DETAIL'; payload: { config: ManagedConfig; content: Record<string, unknown>; schemaInfo: SchemaInfo } }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'OPEN_NEW_DIALOG' }
  | { type: 'CLOSE_NEW_DIALOG' }
  | { type: 'ADD_CONFIG'; payload: ManagedConfig }
  | { type: 'UPDATE_CONFIG'; payload: ManagedConfig }
  | { type: 'DELETE_CONFIG'; payload: string }
  | { type: 'UPDATE_CONTENT'; payload: Record<string, unknown> }

const initialState: AppState = {
  configs: [],
  plugins: [],
  selectedConfigId: null,
  selectedConfig: null,
  configContent: null,
  schemaInfo: null,
  isLoading: false,
  error: null,
  isNewDialogOpen: false,
}

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_CONFIGS':
      return { ...state, configs: action.payload }
    case 'SET_PLUGINS':
      return { ...state, plugins: action.payload }
    case 'SELECT_CONFIG':
      return { 
        ...state, 
        selectedConfigId: action.payload,
        selectedConfig: null,
        configContent: null,
        schemaInfo: null,
      }
    case 'SET_CONFIG_DETAIL':
      return {
        ...state,
        selectedConfig: action.payload.config,
        configContent: action.payload.content,
        schemaInfo: action.payload.schemaInfo,
      }
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }
    case 'SET_ERROR':
      return { ...state, error: action.payload }
    case 'OPEN_NEW_DIALOG':
      return { ...state, isNewDialogOpen: true }
    case 'CLOSE_NEW_DIALOG':
      return { ...state, isNewDialogOpen: false }
    case 'ADD_CONFIG':
      return { ...state, configs: [...state.configs, action.payload] }
    case 'UPDATE_CONFIG':
      return {
        ...state,
        configs: state.configs.map((c) => (c.id === action.payload.id ? action.payload : c)),
        selectedConfig: state.selectedConfig?.id === action.payload.id ? action.payload : state.selectedConfig,
      }
    case 'DELETE_CONFIG':
      return {
        ...state,
        configs: state.configs.filter((c) => c.id !== action.payload),
        selectedConfigId: state.selectedConfigId === action.payload ? null : state.selectedConfigId,
        selectedConfig: state.selectedConfig?.id === action.payload ? null : state.selectedConfig,
        configContent: state.selectedConfig?.id === action.payload ? null : state.configContent,
        schemaInfo: state.selectedConfig?.id === action.payload ? null : state.schemaInfo,
      }
    case 'UPDATE_CONTENT':
      return { ...state, configContent: action.payload }
    default:
      return state
  }
}

interface AppContextType extends AppState {
  dispatch: React.Dispatch<AppAction>
  loadConfigs: () => Promise<void>
  loadPlugins: () => Promise<void>
  selectConfig: (id: string | null) => Promise<void>
  createConfig: (data: { name: string; pluginId: string; filePath: string }) => Promise<ManagedConfig>
  saveConfig: () => Promise<void>
  applyConfig: () => Promise<void>
  deleteConfig: (id: string) => Promise<void>
  updateContent: (content: Record<string, unknown>) => void
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState)

  const loadConfigs = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      const configs = await configApi.getConfigs()
      dispatch({ type: 'SET_CONFIGS', payload: configs })
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: String(error) })
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }, [])

  const loadPlugins = useCallback(async () => {
    try {
      const plugins = await pluginApi.getPlugins()
      dispatch({ type: 'SET_PLUGINS', payload: plugins })
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: String(error) })
    }
  }, [])

  const selectConfig = useCallback(async (id: string | null) => {
    dispatch({ type: 'SELECT_CONFIG', payload: id })
    if (!id) return

    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      const { config, content } = await configApi.getConfig(id)
      const schema = await pluginApi.getSchema(config.pluginId)
      
      // 处理 schema，生成 ProcessedField 数组
      const schemaInfo: SchemaInfo = {
        title: getSchemaTitle(schema),
        description: getSchemaDescription(schema),
        fields: processSchema(schema),
        raw: schema,
      }
      
      // 合并配置内容和默认值：默认值作为基础，配置内容覆盖
      const defaults = generateDefaults(schema)
      const mergedContent = deepMerge(defaults, content)
      
      dispatch({ type: 'SET_CONFIG_DETAIL', payload: { config, content: mergedContent, schemaInfo } })
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: String(error) })
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }, [])

  const createConfig = useCallback(async (data: { name: string; pluginId: string; filePath: string }) => {
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      const config = await configApi.createConfig(data)
      dispatch({ type: 'ADD_CONFIG', payload: config })
      dispatch({ type: 'CLOSE_NEW_DIALOG' })
      await selectConfig(config.id)
      return config
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }, [selectConfig])

  const saveConfig = useCallback(async () => {
    if (!state.selectedConfigId || !state.configContent) return

    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      const updated = await configApi.updateConfig(state.selectedConfigId, {
        content: state.configContent,
      })
      dispatch({ type: 'UPDATE_CONFIG', payload: updated })
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: String(error) })
      throw error
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }, [state.selectedConfigId, state.configContent])

  const applyConfig = useCallback(async () => {
    if (!state.selectedConfigId) return

    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      await configApi.applyConfig(state.selectedConfigId)
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: String(error) })
      throw error
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }, [state.selectedConfigId])

  const deleteConfig = useCallback(async (id: string) => {
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      await configApi.deleteConfig(id)
      dispatch({ type: 'DELETE_CONFIG', payload: id })
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: String(error) })
      throw error
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }, [])

  const updateContent = useCallback((content: Record<string, unknown>) => {
    dispatch({ type: 'UPDATE_CONTENT', payload: content })
  }, [])

  // 初始化加载
  useEffect(() => {
    loadConfigs()
    loadPlugins()
  }, [loadConfigs, loadPlugins])

  return (
    <AppContext.Provider
      value={{
        ...state,
        dispatch,
        loadConfigs,
        loadPlugins,
        selectConfig,
        createConfig,
        saveConfig,
        applyConfig,
        deleteConfig,
        updateContent,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider')
  }
  return context
}
