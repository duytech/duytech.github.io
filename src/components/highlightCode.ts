import { createHighlighterCoreSync } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import csharp from 'shiki/langs/csharp.mjs'
import sql from 'shiki/langs/sql.mjs'
import tsx from 'shiki/langs/tsx.mjs'
import yaml from 'shiki/langs/yaml.mjs'
import darkTheme from 'shiki/themes/dark-plus.mjs'
import lightTheme from 'shiki/themes/light-plus.mjs'

const highlighter = createHighlighterCoreSync({
  // Only the languages the pages use, to keep the download small.
  langs: [csharp, sql, tsx, yaml],
  themes: [lightTheme, darkTheme],
  engine: createJavaScriptRegexEngine(),
})

/** Shiki escapes the code, so the HTML holds only its own tags. */
export function highlightCode(code: string, language: string): string {
  return highlighter.codeToHtml(code, {
    lang: language,
    themes: { light: 'light-plus', dark: 'dark-plus' },
    defaultColor: 'light-dark()',
    // The theme's navy variables look black next to the punctuation.
    colorReplacements: { 'light-plus': { '#001080': '#0070c1' } },
    structure: 'inline',
  })
}
