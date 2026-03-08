#!/bin/bash
# 重新加载 nginx 配置
# 无需重启即可应用新配置

# 首先验证配置
nginx -t
if [ $? -ne 0 ]; then
  echo "Error: Config validation failed, reload aborted" >&2
  exit 1
fi

# 重新加载配置
nginx -s reload
echo "Nginx configuration reloaded successfully"
