#!/bin/bash
# 将 YAML 中间表示转换为 nginx.conf
#
# 参数:
#   $1 - YAML 文件路径 (yamlPath)
#   $2 - 输出的 nginx 配置文件路径 (configPath)

YAML_PATH="$1"
CONFIG_PATH="$2"

if [ -z "$YAML_PATH" ] || [ -z "$CONFIG_PATH" ]; then
    echo "Usage: fromYaml.sh <yaml_path> <config_path>" >&2
    exit 1
fi

if [ ! -f "$YAML_PATH" ]; then
    echo "YAML file not found: $YAML_PATH" >&2
    exit 1
fi

# 使用 Python 将 YAML 转换为 nginx 配置格式
python3 << 'EOF' - "$YAML_PATH" "$CONFIG_PATH"
import sys
import yaml

yaml_path = sys.argv[1]
config_path = sys.argv[2]

def stringify_nginx(obj, indent=0):
    """将 Python 对象转换为 nginx 配置格式"""
    spaces = '    ' * indent
    result = []
    
    if not isinstance(obj, dict):
        return str(obj)
    
    for key, value in obj.items():
        # 跳过内部属性
        if key.startswith('_'):
            continue
        
        if isinstance(value, list):
            for item in value:
                if isinstance(item, dict):
                    # 块
                    args = item.get('_args', '')
                    block_header = f"{spaces}{key}"
                    if args:
                        block_header += f" {args}"
                    block_header += " {"
                    result.append(block_header)
                    result.append(stringify_nginx(item, indent + 1))
                    result.append(f"{spaces}}}")
                    result.append("")
                else:
                    # 重复指令
                    result.append(f"{spaces}{key} {item};")
        elif isinstance(value, dict):
            # 块
            args = value.get('_args', '')
            block_header = f"{spaces}{key}"
            if args:
                block_header += f" {args}"
            block_header += " {"
            result.append(block_header)
            result.append(stringify_nginx(value, indent + 1))
            result.append(f"{spaces}}}")
            result.append("")
        else:
            # 普通指令
            result.append(f"{spaces}{key} {value};")
    
    return '\n'.join(result)

with open(yaml_path, 'r') as f:
    config = yaml.safe_load(f) or {}

nginx_config = stringify_nginx(config)

with open(config_path, 'w') as f:
    f.write(nginx_config)
    f.write('\n')

print(f"Converted {yaml_path} to {config_path}")
EOF
