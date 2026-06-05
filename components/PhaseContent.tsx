import React from 'react'
import AdaptedBanner from './AdaptedBanner'

/**
 * Renders phase content with proper visual hierarchy.
 * Supports:
 *   **entire line bold**  → styled section heading with larger bold text
 *   **inline bold**       → <strong>
 *   • bullet line         → styled bullet item
 *   [ADAPTED_BANNER]      → inline "Adapted to your previous inputs" banner
 *   blank line            → paragraph break
 *   regular text          → paragraph
 */

function renderInline(text: string): React.ReactNode[] {
  // Split on **...** for inline bold
  const parts = text.split(/\*\*(.+?)\*\*/)
  return parts.map((part, i) =>
    i % 2 === 1
      ? <strong key={i} style={{ color: '#e8eaf0', fontWeight: 600 }}>{part}</strong>
      : <React.Fragment key={i}>{part}</React.Fragment>
  )
}

interface Block {
  type: 'heading' | 'bullet' | 'paragraph' | 'spacer' | 'divider' | 'adapted-banner'
  text?: string
}

function parse(content: string): Block[] {
  const lines = content.split('\n')
  const blocks: Block[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    if (line.trim() === '') {
      // Collapse consecutive spacers
      if (blocks.length > 0 && blocks[blocks.length - 1].type !== 'spacer') {
        blocks.push({ type: 'spacer' })
      }
      continue
    }

    // Full-line divider: ---
    if (line.trim() === '---') {
      blocks.push({ type: 'divider' })
      continue
    }

    // Adapted banner marker
    if (line.trim() === '[ADAPTED_BANNER]') {
      blocks.push({ type: 'adapted-banner' })
      continue
    }

    // Full-line heading: **text** (entire trimmed line wrapped in **)
    if (/^\*\*(.+)\*\*$/.test(line.trim())) {
      blocks.push({ type: 'heading', text: line.trim().replace(/^\*\*|\*\*$/g, '') })
      continue
    }

    // Bullet
    if (line.trimStart().startsWith('• ') || line.trimStart().startsWith('- ')) {
      blocks.push({ type: 'bullet', text: line.trimStart().replace(/^[•\-]\s+/, '') })
      continue
    }

    blocks.push({ type: 'paragraph', text: line })
  }

  return blocks
}

interface Props {
  content: string
}

export default function PhaseContent({ content }: Props) {
  const blocks = parse(content)

  return (
    <div className="leading-relaxed" style={{ color: '#a0a6bc' }}>
      {blocks.map((block, i) => {
        if (block.type === 'adapted-banner') {
          return <AdaptedBanner key={i} />
        }

        if (block.type === 'divider') {
          return (
            <hr
              key={i}
              className="my-4"
              style={{ border: 'none', borderTop: '1px solid var(--color-border)', opacity: 0.6 }}
            />
          )
        }

        if (block.type === 'spacer') {
          return <div key={i} className="h-3" />
        }

        if (block.type === 'heading') {
          return (
            <p
              key={i}
              className="text-base font-bold mt-4 mb-1.5 first:mt-0"
              style={{ color: '#e8eaf0' }}
            >
              {renderInline(block.text!)}
            </p>
          )
        }

        if (block.type === 'bullet') {
          return (
            <div key={i} className="flex items-start gap-2 mb-1.5">
              <span className="flex-shrink-0 mt-1.5 w-1.5 h-1.5 rounded-full" style={{ background: 'var(--color-accent)', opacity: 0.7 }} />
              <span className="text-sm" style={{ color: '#a0a6bc' }}>
                {renderInline(block.text!)}
              </span>
            </div>
          )
        }

        // paragraph
        return (
          <p key={i} className="text-sm mb-1" style={{ color: '#a0a6bc' }}>
            {renderInline(block.text!)}
          </p>
        )
      })}
    </div>
  )
}
