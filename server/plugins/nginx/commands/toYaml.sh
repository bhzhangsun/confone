#!/bin/bash
# 将 nginx.conf 转换为 YAML 中间表示
# 使用 crossplane 解析 nginx 配置，然后转换为 YAML
#
# 参数:
#   $1 - nginx 配置文件路径 (configPath)
#   $2 - 输出的 YAML 文件路径 (yamlPath)

CONFIG_PATH="$1"
YAML_PATH="$2"

if [ -z "$CONFIG_PATH" ] || [ -z "$YAML_PATH" ]; then
    echo "Usage: toYaml.sh <config_path> <yaml_path>" >&2
    exit 1
fi

if [ ! -f "$CONFIG_PATH" ]; then
    echo "Config file not found: $CONFIG_PATH" >&2
    exit 1
fi

# 使用 crossplane 解析 nginx 配置为 JSON
# 然后使用 yq 转换为 YAML
if command -v crossplane &> /dev/null; then
    # crossplane 输出 JSON，使用 python 转换为 YAML
    crossplane parse "$CONFIG_PATH" | python3 -c "
import sys
import json
import yaml

data = json.load(sys.stdin)
# crossplane 输出格式: { status: 'ok', errors: [], config: [...] }
# 我们只需要 config 部分
config = data.get('config', [{}])[0] if data.get('status') == 'ok' else {}
yaml.dump(config, sys.stdout, default_flow_style=False, allow_unicode=True)
" > "$YAML_PATH"
else
    # 如果没有 crossplane，使用简易解析
    # 这里只是一个示例，实际应该安装 crossplane
    echo "Warning: crossplane not found, using fallback parser" >&2
    
    python3 << 'EOF' - "$CONFIG_PATH" "$YAML_PATH"
import sys
import yaml
import re

config_path = sys.argv[1]
yaml_path = sys.argv[2]

def parse_nginx_config(content):
    """简易 nginx 配置解析器"""
    result = {}
    lines = content.split('\n')
    stack = [result]
    
    for line in lines:
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        
        # 块开始
        if '{' in line:
            block_def = line.replace('{', '').strip()
            parts = block_def.split(None, 1)
            key = parts[0] if parts else 'unknown'
            value = parts[1] if len(parts) > 1 else None
            
            new_block = {'_args': value} if value else {}
            current = stack[-1]
            
            if key in current:
                if not isinstance(current[key], list):
                    current[key] = [current[key]]
                current[key].append(new_block)
            else:
                current[key] = new_block
            
            stack.append(new_block)
            continue
        
        # 块结束
        if line == '}':
            if len(stack) > 1:
                stack.pop()
            continue
        
        # 指令
        match = re.match(r'^(\S+)\s+(.+?);?$', line)
        if match:
            key, value = match.groups()
            value = value.rstrip(';').strip()
            current = stack[-1]
            
            if key in current:
                if not isinstance(current[key], list):
                    current[key] = [current[key]]
                current[key].append(value)
            else:
                current[key] = value
    
    return result

with open(config_path, 'r') as f:
    content = f.read()

config = parse_nginx_config(content)

with open(yaml_path, 'w') as f:
    yaml.dump(config, f, default_flow_style=False, allow_unicode=True)
EOF
fi

echo "Converted $CONFIG_PATH to $YAML_PATH"
