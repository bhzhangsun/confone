import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import pluginRoutes from './routes/plugin.js'
import configRoutes from './routes/config.js'
import fileRoutes from './routes/file.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = process.env.PORT || 3001
const isProduction = process.env.NODE_ENV === 'production'

// 中间件
app.use(cors())
app.use(express.json())

// API 路由
app.use('/api/plugins', pluginRoutes)
app.use('/api/configs', configRoutes)
app.use('/api/file', fileRoutes)

// 健康检查
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// 生产环境：托管前端静态文件
if (isProduction) {
  const publicPath = path.join(__dirname, '../public')
  app.use(express.static(publicPath))
  
  // SPA fallback - 所有非 API 路由返回 index.html
  app.get('*', (_req, res) => {
    res.sendFile(path.join(publicPath, 'index.html'))
  })
}

// 启动服务
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
  if (isProduction) {
    console.log('Serving static files from dist/public')
  }
})
