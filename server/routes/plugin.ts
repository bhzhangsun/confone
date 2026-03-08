import { Router } from 'express'
import { PluginService } from '../services/PluginService.js'
import type { ApiResponse, PluginManifest, PluginSchema } from '../types/index.js'

const router = Router()

// 获取所有插件
router.get('/', async (_req, res) => {
  try {
    const plugins = await PluginService.getPlugins()
    const response: ApiResponse<PluginManifest[]> = { success: true, data: plugins }
    res.json(response)
  } catch (error) {
    const response: ApiResponse = { success: false, error: String(error) }
    res.status(500).json(response)
  }
})

// 获取单个插件
router.get('/:id', async (req, res) => {
  try {
    const plugin = await PluginService.getPlugin(req.params.id)
    if (!plugin) {
      const response: ApiResponse = { success: false, error: 'Plugin not found' }
      return res.status(404).json(response)
    }
    const response: ApiResponse<PluginManifest> = { success: true, data: plugin }
    res.json(response)
  } catch (error) {
    const response: ApiResponse = { success: false, error: String(error) }
    res.status(500).json(response)
  }
})

// 获取插件 Schema
router.get('/:id/schema', async (req, res) => {
  try {
    const schema = await PluginService.getPluginSchema(req.params.id)
    if (!schema) {
      const response: ApiResponse = { success: false, error: 'Schema not found' }
      return res.status(404).json(response)
    }
    const response: ApiResponse<PluginSchema> = { success: true, data: schema }
    res.json(response)
  } catch (error) {
    const response: ApiResponse = { success: false, error: String(error) }
    res.status(500).json(response)
  }
})

export default router
