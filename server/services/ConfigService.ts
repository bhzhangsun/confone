import * as fs from 'fs/promises'
import * as path from 'path'
import * as os from 'os'
import { v4 as uuidv4 } from 'uuid'
import type { ManagedConfig, Settings, CreateConfigRequest, UpdateConfigRequest } from '../types/index.js'
import { PluginService } from './PluginService.js'
import { ConverterService } from './ConverterService.js'

/**
 * 数据目录配置
 * 优先级: CONFONE_DATA_DIR 环境变量 > 用户家目录
 */
function getDataDir(): string {
  return process.env.CONFONE_DATA_DIR || os.homedir()
}

function getSettingsPath(): string {
  return path.join(getDataDir(), 'confone.json')
}

export class ConfigService {
  // 获取当前数据目录
  static getDataDir(): string {
    return getDataDir()
  }

  // 确保数据目录存在
  private static async ensureDataDir(): Promise<void> {
    try {
      await fs.mkdir(getDataDir(), { recursive: true })
    } catch {
      // 目录已存在
    }
  }

  // 读取设置文件
  private static async readSettings(): Promise<Settings> {
    await this.ensureDataDir()

    try {
      const content = await fs.readFile(getSettingsPath(), 'utf-8')
      return JSON.parse(content) as Settings
    } catch {
      // 文件不存在，返回默认设置
      return { configs: [] }
    }
  }

  // 保存设置文件
  private static async saveSettings(settings: Settings): Promise<void> {
    await this.ensureDataDir()
    await fs.writeFile(getSettingsPath(), JSON.stringify(settings, null, 2), 'utf-8')
  }

  // 获取所有已管理的配置
  static async getConfigs(): Promise<ManagedConfig[]> {
    const settings = await this.readSettings()
    return settings.configs
  }

  // 获取单个配置（含内容）
  // 使用 ConverterService 统一处理所有格式
  static async getConfig(id: string): Promise<{ 
    config: ManagedConfig
    content: Record<string, unknown>
    yamlPath?: string  // YAML 临时文件路径，用于调试
  } | null> {
    const settings = await this.readSettings()
    const config = settings.configs.find((c) => c.id === id)

    if (!config) return null

    const plugin = await PluginService.getPlugin(config.pluginId)
    if (!plugin) return null

    try {
      // 使用 ConverterService 加载配置
      const { data, yamlPath } = await ConverterService.loadConfig(
        config.filePath,
        plugin.configFormat,
        plugin
      )
      return { config, content: data, yamlPath }
    } catch (error) {
      // 转换失败时报错
      const err = error as Error
      throw new Error(`Failed to load config: ${err.message}`)
    }
  }

  // 创建新配置
  static async createConfig(data: CreateConfigRequest): Promise<ManagedConfig> {
    const settings = await this.readSettings()
    const plugin = await PluginService.getPlugin(data.pluginId)

    if (!plugin) {
      throw new Error(`Plugin not found: ${data.pluginId}`)
    }

    // 检查文件是否存在
    let fileExists = false
    try {
      await fs.access(data.filePath)
      fileExists = true
    } catch {
      // 文件不存在，需要创建
    }

    if (!fileExists) {
      // 确保目录存在
      await fs.mkdir(path.dirname(data.filePath), { recursive: true })
      
      // 使用 ConverterService 创建空配置文件
      await ConverterService.saveConfig({}, data.filePath, plugin.configFormat, plugin)
    }

    const now = new Date().toISOString()
    const config: ManagedConfig = {
      id: uuidv4(),
      name: data.name,
      pluginId: data.pluginId,
      filePath: data.filePath,
      createdAt: now,
      updatedAt: now,
    }

    settings.configs.push(config)
    await this.saveSettings(settings)

    return config
  }

  // 更新配置
  static async updateConfig(id: string, data: UpdateConfigRequest): Promise<ManagedConfig | null> {
    const settings = await this.readSettings()
    const configIndex = settings.configs.findIndex((c) => c.id === id)

    if (configIndex === -1) return null

    const config = settings.configs[configIndex]
    const plugin = await PluginService.getPlugin(config.pluginId)

    if (!plugin) {
      throw new Error(`Plugin not found: ${config.pluginId}`)
    }

    // 更新名称
    if (data.name) {
      config.name = data.name
    }

    // 保存内容到文件
    if (data.content) {
      // 使用 ConverterService 保存配置
      await ConverterService.saveConfig(
        data.content,
        config.filePath,
        plugin.configFormat,
        plugin
      )
    }

    config.updatedAt = new Date().toISOString()
    settings.configs[configIndex] = config
    await this.saveSettings(settings)

    return config
  }

  // 删除配置
  static async deleteConfig(id: string): Promise<boolean> {
    const settings = await this.readSettings()
    const configIndex = settings.configs.findIndex((c) => c.id === id)

    if (configIndex === -1) return false

    settings.configs.splice(configIndex, 1)
    await this.saveSettings(settings)

    return true
  }

  // 验证配置文件
  static async validateConfig(id: string): Promise<{ stdout: string; stderr: string }> {
    const settings = await this.readSettings()
    const config = settings.configs.find((c) => c.id === id)

    if (!config) {
      throw new Error('Config not found')
    }

    // 使用 validate.sh 验证配置，传入配置文件路径
    return PluginService.executeCommand(config.pluginId, 'validate.sh', [config.filePath])
  }

  // 应用配置（先验证再重载）
  static async applyConfig(id: string): Promise<{ stdout: string; stderr: string }> {
    const settings = await this.readSettings()
    const config = settings.configs.find((c) => c.id === id)

    if (!config) {
      throw new Error('Config not found')
    }

    // 先验证配置
    const validateResult = await PluginService.executeCommand(config.pluginId, 'validate.sh', [config.filePath])
    
    // 如果验证失败（stderr 有内容或 stdout 包含 error），抛出错误
    if (validateResult.stderr && validateResult.stderr.toLowerCase().includes('error')) {
      throw new Error(`配置验证失败: ${validateResult.stderr}`)
    }

    // 验证通过，执行重载
    return PluginService.executeCommand(config.pluginId, 'reload.sh')
  }

  // 检查文件是否存在
  static async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath)
      return true
    } catch {
      return false
    }
  }

  // 读取文件内容
  static async readFile(filePath: string): Promise<string> {
    return fs.readFile(filePath, 'utf-8')
  }

  // 清理临时文件
  static async cleanupTmpFiles(): Promise<void> {
    await ConverterService.cleanupTmpFiles()
  }
}
