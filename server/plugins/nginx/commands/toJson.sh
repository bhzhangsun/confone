#!/bin/bash
# 将 nginx.conf 转换为 JSON 格式
# 使用 crossplane 工具解析 nginx 配置
# 参数: $1 = nginx.conf 文件路径

CONFIG_PATH="$1"

if [ -z "$CONFIG_PATH" ]; then
  echo "Error: Config path is required" >&2
  exit 1
fi

if [ ! -f "$CONFIG_PATH" ]; then
  echo "Error: Config file not found: $CONFIG_PATH" >&2
  exit 1
fi

# 使用 crossplane 解析 nginx 配置为 JSON
crossplane parse "$CONFIG_PATH"
