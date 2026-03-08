import { Router } from 'express'
import { ConfigService } from '../services/ConfigService.js'
import type { ApiResponse, ManagedConfig, CreateConfigRequest, UpdateConfigRequest } from '../types/index.js'

const router = Router()

// 获取所有配置
router.get('/', async (_req, res) => {
  try {
    const configs = await ConfigService.getConfigs()
    const response: ApiResponse<ManagedConfig[]> = { success: true, data: configs }
    res.json(response)
  } catch (error) {
    const response: ApiResponse = { success: false, error: String(error) }
    res.status(500).json(response)
  }
})

// 获取单个配置（含内容）
router.get('/:id', async (req, res) => {
  try {
    const result = await ConfigService.getConfig(req.params.id)
    if (!result) {
      const response: ApiResponse = { success: false, error: 'Config not found' }
      return res.status(404).json(response)
    }
    const response: ApiResponse<typeof result> = { success: true, data: result }
    res.json(response)
  } catch (error) {
    const response: ApiResponse = { success: false, error: String(error) }
    res.status(500).json(response)
  }
})

// 创建配置
router.post('/', async (req, res) => {
  try {
    const data = req.body as CreateConfigRequest
    const config = await ConfigService.createConfig(data)
    const response: ApiResponse<ManagedConfig> = { success: true, data: config }
    res.status(201).json(response)
  } catch (error) {
    const response: ApiResponse = { success: false, error: String(error) }
    res.status(500).json(response)
  }
})

// 更新配置
router.put('/:id', async (req, res) => {
  try {
    const data = req.body as UpdateConfigRequest
    const config = await ConfigService.updateConfig(req.params.id, data)
    if (!config) {
      const response: ApiResponse = { success: false, error: 'Config not found' }
      return res.status(404).json(response)
    }
    const response: ApiResponse<ManagedConfig> = { success: true, data: config }
    res.json(response)
  } catch (error) {
    const response: ApiResponse = { success: false, error: String(error) }
    res.status(500).json(response)
  }
})

// 删除配置
router.delete('/:id', async (req, res) => {
  try {
    const success = await ConfigService.deleteConfig(req.params.id)
    if (!success) {
      const response: ApiResponse = { success: false, error: 'Config not found' }
      return res.status(404).json(response)
    }
    const response: ApiResponse = { success: true }
    res.json(response)
  } catch (error) {
    const response: ApiResponse = { success: false, error: String(error) }
    res.status(500).json(response)
  }
})

// 验证配置
router.post('/:id/validate', async (req, res) => {
  try {
    const result = await ConfigService.validateConfig(req.params.id)
    const response: ApiResponse<typeof result> = { success: true, data: result }
    res.json(response)
  } catch (error) {
    const response: ApiResponse = { success: false, error: String(error) }
    res.status(500).json(response)
  }
})

// 应用配置（先验证再重载）
router.post('/:id/apply', async (req, res) => {
  try {
    const result = await ConfigService.applyConfig(req.params.id)
    const response: ApiResponse<typeof result> = { success: true, data: result }
    res.json(response)
  } catch (error) {
    const response: ApiResponse = { success: false, error: String(error) }
    res.status(500).json(response)
  }
})

export default router
