#!/bin/bash
# 验证 nginx 配置文件语法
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

# 使用 nginx -t 验证配置
nginx -t -c "$CONFIG_PATH"
