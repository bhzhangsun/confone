#!/bin/bash
# 将 JSON 格式转换为 nginx.conf
# 使用 crossplane 工具构建 nginx 配置
# 参数: $1 = JSON 文件路径, $2 = 输出的 nginx.conf 路径

JSON_PATH="$1"
CONFIG_PATH="$2"

if [ -z "$JSON_PATH" ] || [ -z "$CONFIG_PATH" ]; then
  echo "Error: Both JSON path and config path are required" >&2
  exit 1
fi

if [ ! -f "$JSON_PATH" ]; then
  echo "Error: JSON file not found: $JSON_PATH" >&2
  exit 1
fi

# 使用 crossplane 从 JSON 构建 nginx 配置
crossplane build "$JSON_PATH" -o "$(dirname "$CONFIG_PATH")"
