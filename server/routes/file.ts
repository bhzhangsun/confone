import { Router } from 'express'
import { ConfigService } from '../services/ConfigService.js'
import type { ApiResponse } from '../types/index.js'

const router = Router()

// 检查文件是否存在
router.post('/exists', async (req, res) => {
  try {
    const { filePath } = req.body as { filePath: string }
    const exists = await ConfigService.fileExists(filePath)
    const response: ApiResponse<{ exists: boolean }> = { success: true, data: { exists } }
    res.json(response)
  } catch (error) {
    const response: ApiResponse = { success: false, error: String(error) }
    res.status(500).json(response)
  }
})

// 读取文件内容
router.post('/read', async (req, res) => {
  try {
    const { filePath } = req.body as { filePath: string }
    const content = await ConfigService.readFile(filePath)
    const response: ApiResponse<{ content: string }> = { success: true, data: { content } }
    res.json(response)
  } catch (error) {
    const response: ApiResponse = { success: false, error: String(error) }
    res.status(500).json(response)
  }
})

export default router
