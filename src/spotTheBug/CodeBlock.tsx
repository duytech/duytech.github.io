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
