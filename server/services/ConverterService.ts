import * as fs from 'fs/promises'
import * as path from 'path'
import * as yaml from 'yaml'
import * as toml from 'toml'
import * as ini from 'ini'
import { exec } from 'child_process'
import { promisify } from 'util'
import { fileURLToPath } from 'url'
import type { ConfigFormat, PluginManifest } from '../types/index.js'
import { BUILTIN_FORMATS } from '../types/index.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const execAsync = promisify(exec)
const TMP_DIR = path.join(process.cwd(), '.tmp')
// plugins 目录位于 server 目录下
const PLUGINS_DIR = path.join(__dirname, '../plugins')

/**
 * ConverterService - 配置格式转换层
 * 
 * 架构设计:
 * - 中间表示: YAML (驻留临时文件)
 * - 内置转换: JSON, YAML, TOML, INI
 * - 插件转换: nginx, xml 等通过 manifest.commands 定义
 * 
 * 数据流:
 * 加载: 用户配置文件 → toYaml → YAML临时文件 → JS对象 → 编辑器
 * 保存: JS对象 → YAML临时文件 → fromYaml → 用户配置文件
 */
export class ConverterService {
  
  /**
   * 确保临时目录存在
   */
  private static async ensureTmpDir(): Promise<void> {
    await fs.mkdir(TMP_DIR, { recursive: true })
  }

  /**
   * 生成临时文件路径
   */
  private static getTmpFilePath(prefix: string, ext: string): string {
    return path.join(TMP_DIR, `${prefix}-${Date.now()}.${ext}`)
  }

  /**
   * 检查是否为内置支持的格式
   */
  static isBuiltinFormat(format: ConfigFormat): boolean {
    return (BUILTIN_FORMATS as readonly string[]).includes(format)
  }

  /**
   * 将用户配置文件转换为 YAML 中间表示
   * 
   * @param configPath 用户配置文件路径
   * @param format 配置文件格式
   * @param plugin 插件信息 (用于非内置格式)
   * @returns YAML 临时文件路径
   */
  static async toYaml(
    configPath: string,
    format: ConfigFormat,
    plugin?: PluginManifest | null
  ): Promise<string> {
    await this.ensureTmpDir()
    
    const content = await fs.readFile(configPath, 'utf-8')
    let data: Record<string, unknown>

    // 内置格式转换
    if (this.isBuiltinFormat(format)) {
      data = this.parseBuiltinFormat(content, format)
    } 
    // 插件格式转换
    else if (plugin?.commands?.toYaml) {
      const yamlPath = this.getTmpFilePath('config', 'yaml')
      await this.executePluginCommand(plugin, 'toYaml', {
        configPath,
        yamlPath
      })
      // 直接返回插件生成的 YAML 文件
      return yamlPath
    } 
    else {
      throw new Error(`Unsupported format "${format}": no built-in converter and plugin does not provide toYaml command`)
    }

    // 将解析后的数据写入 YAML 临时文件
    const yamlPath = this.getTmpFilePath('config', 'yaml')
    const yamlContent = yaml.stringify(data, {
      indent: 2,
      lineWidth: 0, // 不自动换行
    })
    await fs.writeFile(yamlPath, yamlContent, 'utf-8')
    
    return yamlPath
  }

  /**
   * 将 YAML 中间表示转换为用户配置文件格式
   * 
   * @param yamlPath YAML 临时文件路径
   * @param configPath 目标配置文件路径
   * @param format 配置文件格式
   * @param plugin 插件信息 (用于非内置格式)
   */
  static async fromYaml(
    yamlPath: string,
    configPath: string,
    format: ConfigFormat,
    plugin?: PluginManifest | null
  ): Promise<void> {
    // 内置格式转换
    if (this.isBuiltinFormat(format)) {
      const yamlContent = await fs.readFile(yamlPath, 'utf-8')
      const data = yaml.parse(yamlContent) || {}
      const content = this.stringifyBuiltinFormat(data, format)
      await fs.writeFile(configPath, content, 'utf-8')
    } 
    // 插件格式转换
    else if (plugin?.commands?.fromYaml) {
      await this.executePluginCommand(plugin, 'fromYaml', {
        yamlPath,
        configPath
      })
    } 
    else {
      throw new Error(`Unsupported format "${format}": no built-in converter and plugin does not provide fromYaml command`)
    }
  }

  /**
   * 从用户配置文件加载为 JS 对象
   * 返回 YAML 临时文件路径和解析后的数据
   */
  static async loadConfig(
    configPath: string,
    format: ConfigFormat,
    plugin?: PluginManifest | null
  ): Promise<{ yamlPath: string; data: Record<string, unknown> }> {
    const yamlPath = await this.toYaml(configPath, format, plugin)
    const yamlContent = await fs.readFile(yamlPath, 'utf-8')
    const data = yaml.parse(yamlContent) || {}
    
    return { yamlPath, data }
  }

  /**
   * 将 JS 对象保存为用户配置文件
   */
  static async saveConfig(
    data: Record<string, unknown>,
    configPath: string,
    format: ConfigFormat,
    plugin?: PluginManifest | null
  ): Promise<void> {
    await this.ensureTmpDir()
    
    // 先写入 YAML 临时文件
    const yamlPath = this.getTmpFilePath('config', 'yaml')
    const yamlContent = yaml.stringify(data, {
      indent: 2,
      lineWidth: 0,
    })
    await fs.writeFile(yamlPath, yamlContent, 'utf-8')
    
    // 转换为目标格式
    await this.fromYaml(yamlPath, configPath, format, plugin)
    
    // 清理临时文件
    await fs.unlink(yamlPath).catch(() => {})
  }

  /**
   * 直接解析配置内容为 JS 对象 (用于内置格式)
   */
  static parseBuiltinFormat(content: string, format: ConfigFormat): Record<string, unknown> {
    switch (format) {
      case 'json':
        return JSON.parse(content)
      case 'yaml':
        return yaml.parse(content) || {}
      case 'toml':
        return toml.parse(content)
      case 'ini':
        return ini.parse(content)
      default:
        throw new Error(`Not a built-in format: ${format}`)
    }
  }

  /**
   * 将 JS 对象序列化为配置内容 (用于内置格式)
   */
  static stringifyBuiltinFormat(data: Record<string, unknown>, format: ConfigFormat): string {
    switch (format) {
      case 'json':
        return JSON.stringify(data, null, 2)
      case 'yaml':
        return yaml.stringify(data, { indent: 2, lineWidth: 0 })
      case 'toml':
        return this.stringifyToml(data)
      case 'ini':
        return ini.stringify(data)
      default:
        throw new Error(`Not a built-in format: ${format}`)
    }
  }

  /**
   * 简易 TOML 序列化
   */
  private static stringifyToml(obj: Record<string, unknown>, prefix = ''): string {
    let result = ''
    const sections: string[] = []

    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        const sectionKey = prefix ? `${prefix}.${key}` : key
        sections.push(`[${sectionKey}]\n${this.stringifyToml(value as Record<string, unknown>, sectionKey)}`)
      } else if (Array.isArray(value)) {
        result += `${key} = ${JSON.stringify(value)}\n`
      } else if (typeof value === 'string') {
        result += `${key} = "${value}"\n`
      } else {
        result += `${key} = ${value}\n`
      }
    }

    return result + sections.join('\n')
  }

  /**
   * 执行插件命令
   */
  private static async executePluginCommand(
    plugin: PluginManifest,
    commandName: string,
    variables: Record<string, string>
  ): Promise<{ stdout: string; stderr: string }> {
    const commandTemplate = plugin.commands?.[commandName]
    if (!commandTemplate) {
      throw new Error(`Plugin "${plugin.id}" does not define command: ${commandName}`)
    }

    // 替换变量占位符 ${varName}
    let command = commandTemplate
    for (const [key, value] of Object.entries(variables)) {
      command = command.replace(new RegExp(`\\$\\{${key}\\}`, 'g'), value)
    }

    // 执行命令
    try {
      return await execAsync(command, {
        cwd: path.join(PLUGINS_DIR, plugin.id)
      })
    } catch (error) {
      const err = error as { stderr?: string; message?: string }
      throw new Error(`Command "${commandName}" failed: ${err.stderr || err.message}`)
    }
  }

  /**
   * 清理所有临时文件
   */
  static async cleanupTmpFiles(): Promise<void> {
    try {
      const files = await fs.readdir(TMP_DIR)
      await Promise.all(
        files.map(file => fs.unlink(path.join(TMP_DIR, file)).catch(() => {}))
      )
    } catch {
      // 目录可能不存在
    }
  }
}
