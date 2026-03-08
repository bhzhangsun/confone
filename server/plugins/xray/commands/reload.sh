#!/bin/bash
# 重新加载 Xray 配置

# 首先验证配置
if command -v xray &> /dev/null; then
  xray run -test -c /usr/local/etc/xray/config.json
  if [ $? -ne 0 ]; then
    echo "Error: Config validation failed, reload aborted" >&2
    exit 1
  fi
fi

# 重新加载服务
if command -v systemctl &> /dev/null; then
  sudo systemctl restart xray
  echo "Xray service restarted successfully"
elif command -v launchctl &> /dev/null; then
  # macOS
  launchctl stop xray 2>/dev/null
  launchctl start xray 2>/dev/null
  echo "Xray service restarted successfully"
else
  echo "Warning: Could not restart service automatically"
  echo "Please restart xray manually"
fi
