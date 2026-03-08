import * as fs from 'fs/promises'
import type { ConfigFormat, PluginManifest } from '../types/index.js'
import { ConverterService } from './ConverterService.js'

/**
 * ParserService - 配置文件解析服务
 * 
 * 已重构: 现在委托给 ConverterService 处理所有格式转换
 * 保留此服务是为了向后兼容
 * 
 * @deprecated 推荐直接使用 ConverterService
 */
export class ParserService {
  /**
   * 解析配置文件内容
   * 仅支持内置格式，其他格式请使用 ConverterService
   */
  static parse(content: string, format: ConfigFormat): Record<string, unknown> {
    if (!ConverterService.isBuiltinFormat(format)) {
      throw new Error(`Format "${format}" is not a built-in format. Use ConverterService with plugin commands instead.`)
    }
    return ConverterService.parseBuiltinFormat(content, format)
  }

  /**
   * 序列化配置对象
   * 仅支持内置格式，其他格式请使用 ConverterService
   */
  static stringify(data: Record<string, unknown>, format: ConfigFormat): string {
    if (!ConverterService.isBuiltinFormat(format)) {
      throw new Error(`Format "${format}" is not a built-in format. Use ConverterService with plugin commands instead.`)
    }
    return ConverterService.stringifyBuiltinFormat(data, format)
  }

  /**
   * 读取并解析文件
   * 仅支持内置格式
   */
  static async readAndParse(filePath: string, format: ConfigFormat): Promise<Record<string, unknown>> {
    const content = await fs.readFile(filePath, 'utf-8')
    return this.parse(content, format)
  }

  /**
   * 序列化并写入文件
   * 仅支持内置格式
   */
  static async stringifyAndWrite(
    filePath: string,
    data: Record<string, unknown>,
    format: ConfigFormat
  ): Promise<void> {
    const content = this.stringify(data, format)
    await fs.writeFile(filePath, content, 'utf-8')
  }

  /**
   * 使用 ConverterService 加载配置 (支持所有格式)
   */
  static async loadWithConverter(
    filePath: string,
    format: ConfigFormat,
    plugin?: PluginManifest | null
  ): Promise<{ yamlPath: string; data: Record<string, unknown> }> {
    return ConverterService.loadConfig(filePath, format, plugin)
  }

  /**
   * 使用 ConverterService 保存配置 (支持所有格式)
   */
  static async saveWithConverter(
    data: Record<string, unknown>,
    filePath: string,
    format: ConfigFormat,
    plugin?: PluginManifest | null
  ): Promise<void> {
    return ConverterService.saveConfig(data, filePath, format, plugin)
  }
}
