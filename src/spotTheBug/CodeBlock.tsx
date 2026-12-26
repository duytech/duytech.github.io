// shortcut: this puts Shiki in the main bundle, so every page downloads it (about 108 KB -> 184 KB gzipped).
// Load it with `await import('./highlightCode.ts')` when the first load gets too slow.
import { highlightCode } from './highlightCode.ts'

interface CodeBlockProps {
  label: string
  language: string
  code: string
}

export function CodeBlock({ label, language, code }: CodeBlockProps) {
  const highlightedHtml = highlightCode(code, language)

  // Focusable, so the keyboard can scroll long lines.
  return (
    <pre className="code-block" role="region" aria-label={label} tabIndex={0}>
      <code dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
    </pre>
  )
}
