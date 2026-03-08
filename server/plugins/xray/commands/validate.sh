#!/bin/bash
# 验证 Xray 配置文件
# 参数: $1 = config.json 文件路径

CONFIG_PATH="$1"

if [ -z "$CONFIG_PATH" ]; then
  echo "Error: Config path is required" >&2
  exit 1
fi

if [ ! -f "$CONFIG_PATH" ]; then
  echo "Error: Config file not found: $CONFIG_PATH" >&2
  exit 1
fi

# 检查 JSON 语法
if ! python3 -c "import json; json.load(open('$CONFIG_PATH'))" 2>/dev/null; then
  echo "Error: Invalid JSON syntax" >&2
  exit 1
fi

# 如果安装了 xray，使用 xray 验证
if command -v xray &> /dev/null; then
  xray run -test -c "$CONFIG_PATH"
else
  echo "Xray not installed, JSON syntax check passed"
fi
