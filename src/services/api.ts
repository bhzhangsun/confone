import type { ApiResponse, ManagedConfig, PluginManifest, PluginSchema } from '../types'

const API_BASE = 'http://localhost:3001/api'

async function fetchApi<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  })
  const data: ApiResponse<T> = await response.json()
  if (!data.success) {
    throw new Error(data.error || 'API request failed')
  }
  return data.data as T
}

// 插件 API
export const pluginApi = {
  getPlugins: () => fetchApi<PluginManifest[]>('/plugins'),
  getPlugin: (id: string) => fetchApi<PluginManifest>(`/plugins/${id}`),
  getSchema: (id: string) => fetchApi<PluginSchema>(`/plugins/${id}/schema`),
}

// 配置 API
export const configApi = {
  getConfigs: () => fetchApi<ManagedConfig[]>('/configs'),
  getConfig: (id: string) =>
    fetchApi<{ config: ManagedConfig; content: Record<string, unknown> }>(`/configs/${id}`),
  createConfig: (data: { name: string; pluginId: string; filePath: string }) =>
    fetchApi<ManagedConfig>('/configs', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateConfig: (id: string, data: { name?: string; content: Record<string, unknown> }) =>
    fetchApi<ManagedConfig>(`/configs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteConfig: (id: string) =>
    fetchApi<void>(`/configs/${id}`, {
      method: 'DELETE',
    }),
  applyConfig: (id: string) =>
    fetchApi<{ stdout: string; stderr: string }>(`/configs/${id}/apply`, {
      method: 'POST',
    }),
}

// 文件 API
export const fileApi = {
  exists: (filePath: string) =>
    fetchApi<{ exists: boolean }>('/file/exists', {
      method: 'POST',
      body: JSON.stringify({ filePath }),
    }),
  read: (filePath: string) =>
    fetchApi<{ content: string }>('/file/read', {
      method: 'POST',
      body: JSON.stringify({ filePath }),
    }),
}
