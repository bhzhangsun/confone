import * as fs from 'fs/promises'
import * as path from 'path'
import * as yaml from 'yaml'
import { fileURLToPath } from 'url'
import type { PluginManifest, PluginSchema } from '../types/index.js'
import { ConverterService } from './ConverterService.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// plugins 目录位于 server 目录下
// 开发模式: __dirname 是 server/services，../plugins 指向 server/plugins
// 生产模式: __dirname 是 dist/server/services，../plugins 指向 dist/server/plugins
const PLUGINS_DIR = path.join(__dirname, '../plugins')

export class PluginService {
  // 获取所有已安装的插件
  static async getPlugins(): Promise<PluginManifest[]> {
    const plugins: PluginManifest[] = []

    try {
      const entries = await fs.readdir(PLUGINS_DIR, { withFileTypes: true })

      for (const entry of entries) {
        if (!entry.isDirectory()) continue

        const manifestPath = path.join(PLUGINS_DIR, entry.name, 'manifest.json')

        try {
          const content = await fs.readFile(manifestPath, 'utf-8')
          const manifest = JSON.parse(content) as PluginManifest
          plugins.push(manifest)
        } catch {
          // 跳过无效插件
          console.warn(`Invalid plugin: ${entry.name}`)
        }
      }
    } catch {
      // 插件目录不存在
      console.warn('Plugins directory not found')
    }

    return plugins
  }

  // 获取单个插件
  static async getPlugin(pluginId: string): Promise<PluginManifest | null> {
    const manifestPath = path.join(PLUGINS_DIR, pluginId, 'manifest.json')

    try {
      const content = await fs.readFile(manifestPath, 'utf-8')
      return JSON.parse(content) as PluginManifest
    } catch {
      return null
    }
  }

  // 获取插件 Schema (YAML 格式)
  static async getPluginSchema(pluginId: string): Promise<PluginSchema | null> {
    const schemaPath = path.join(PLUGINS_DIR, pluginId, 'schema.yaml')

    try {
      const content = await fs.readFile(schemaPath, 'utf-8')
      const schema = yaml.parse(content) as PluginSchema
      
      // 确保必要的字段存在
      if (!schema._title) {
        schema._title = pluginId
      }
      
      return schema
    } catch {
      return null
    }
  }

  // 获取插件命令目录
  static getCommandsDir(pluginId: string): string {
    return path.join(PLUGINS_DIR, pluginId, 'commands')
  }

  // 获取插件文档目录
  static getDocsDir(pluginId: string): string {
    return path.join(PLUGINS_DIR, pluginId, 'docs')
  }

  // 执行插件命令（通过脚本文件）
  static async executeCommand(
    pluginId: string,
    command: string,
    args: string[] = []
  ): Promise<{ stdout: string; stderr: string }> {
    const { exec } = await import('child_process')
    const { promisify } = await import('util')
    const execAsync = promisify(exec)

    const commandPath = path.join(this.getCommandsDir(pluginId), command)

    try {
      await fs.access(commandPath)
    } catch {
      throw new Error(`Command not found: ${command}`)
    }

    // 构建带参数的命令，对参数进行引号包裹以处理空格
    const quotedArgs = args.map(arg => `"${arg.replace(/"/g, '\\"')}"`).join(' ')
    const fullCommand = quotedArgs ? `bash "${commandPath}" ${quotedArgs}` : `bash "${commandPath}"`

    return execAsync(fullCommand)
  }

  // 执行 manifest 中定义的生命周期命令
  static async executeLifecycleCommand(
    pluginId: string,
    commandName: string,
    variables: Record<string, string> = {}
  ): Promise<{ stdout: string; stderr: string }> {
    const { exec } = await import('child_process')
    const { promisify } = await import('util')
    const execAsync = promisify(exec)

    const manifest = await this.getPlugin(pluginId)
    if (!manifest) {
      throw new Error(`Plugin not found: ${pluginId}`)
    }

    const commandTemplate = manifest.commands?.[commandName]
    if (!commandTemplate) {
      throw new Error(`Command not defined in manifest: ${commandName}`)
    }

    // 替换变量占位符 ${varName}
    let command = commandTemplate
    for (const [key, value] of Object.entries(variables)) {
      command = command.replace(new RegExp(`\\$\\{${key}\\}`, 'g'), value)
    }

    // 执行命令
    return execAsync(command, {
      cwd: path.join(PLUGINS_DIR, pluginId)
    })
  }

  /**
   * 检查插件是否需要使用转换命令
   * 如果插件定义了 toYaml/fromYaml 命令，则需要使用转换层
   */
  static async requiresConversion(pluginId: string): Promise<boolean> {
    const manifest = await this.getPlugin(pluginId)
    if (!manifest) return false
    
    // 如果不是内置格式，需要转换
    if (!ConverterService.isBuiltinFormat(manifest.configFormat)) {
      return true
    }
    
    // 如果定义了转换命令，也使用转换层
    return !!(manifest.commands?.toYaml || manifest.commands?.fromYaml)
  }

  /**
   * 加载配置文件 (自动选择转换方式)
   */
  static async loadConfig(
    pluginId: string,
    configPath: string
  ): Promise<{ yamlPath: string; data: Record<string, unknown> }> {
    const manifest = await this.getPlugin(pluginId)
    if (!manifest) {
      throw new Error(`Plugin not found: ${pluginId}`)
    }

    return ConverterService.loadConfig(configPath, manifest.configFormat, manifest)
  }

  /**
   * 保存配置文件 (自动选择转换方式)
   */
  static async saveConfig(
    pluginId: string,
    data: Record<string, unknown>,
    configPath: string
  ): Promise<void> {
    const manifest = await this.getPlugin(pluginId)
    if (!manifest) {
      throw new Error(`Plugin not found: ${pluginId}`)
    }

    return ConverterService.saveConfig(data, configPath, manifest.configFormat, manifest)
  }
}
