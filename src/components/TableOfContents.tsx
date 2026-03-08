import { useMemo } from 'react'
import type { ProcessedField } from '../types'

interface TocItem {
  id: string
  title: string
  level: number
}

interface TableOfContentsProps {
  fields: ProcessedField[]
  activeId?: string
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>
}

function extractTocItems(
  fields: ProcessedField[],
  level: number = 1
): TocItem[] {
  const items: TocItem[] = []

  for (const field of fields) {
    items.push({ 
      id: field.path, 
      title: field.title, 
      level 
    })

    // 递归处理嵌套对象（只展开一层）
    if (field.uiType === 'object' && field.children && level < 2) {
      const children = extractTocItems(field.children, level + 1)
      items.push(...children)
    }
  }

  return items
}

export function TableOfContents({ fields, activeId, scrollContainerRef }: TableOfContentsProps) {
  const tocItems = useMemo(() => {
    if (!fields || fields.length === 0) return []
    return extractTocItems(fields)
  }, [fields])

  const handleClick = (id: string) => {
    const element = document.getElementById(`section-${id}`)
    const container = scrollContainerRef?.current
    
    if (element && container) {
      // 计算目标元素相对于滚动容器的位置
      const containerRect = container.getBoundingClientRect()
      const elementRect = element.getBoundingClientRect()
      const offsetTop = elementRect.top - containerRect.top + container.scrollTop
      
      container.scrollTo({
        top: offsetTop - 24, // 24px 顶部边距
        behavior: 'smooth'
      })
    }
  }

  if (tocItems.length === 0) return null

  return (
    <nav className="space-y-1">
      <h4 className="text-sm font-medium text-muted-foreground mb-3">目录</h4>
      {tocItems.map((item) => (
        <button
          key={item.id}
          onClick={() => handleClick(item.id)}
          className={`
            block w-full text-left text-sm py-1 transition-colors
            ${item.level === 1 ? 'pl-0 font-medium' : 'pl-4 text-muted-foreground'}
            ${activeId === item.id 
              ? 'text-primary' 
              : 'hover:text-foreground'
            }
          `}
        >
          {item.title}
        </button>
      ))}
    </nav>
  )
}
