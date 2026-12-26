import { questions } from './questions.ts'
import { useLang, useText } from '../i18n.ts'

export function SpotTheBugPage() {
  const { lang } = useLang()
  const text = useText()

  return (
    <>
      <h1>{text.spotTheBugTitle}</h1>
      {questions.map((question) => (
        <section key={question.id}>
          <h2>{question.title}</h2>
          <p>{question.prompt[lang]}</p>
          <h3>{text.questionContextHeading}</h3>
          <ul>
            {question.context[lang].map((contextLine) => (
              <li key={contextLine}>{contextLine}</li>
            ))}
          </ul>
          {/* Focusable, so the keyboard can scroll long lines. */}
          <pre className="code-block" role="region" aria-label={`${text.questionCodeLabel}: ${question.title}`} tabIndex={0}>
            <code>{question.code}</code>
          </pre>
        </section>
      ))}
    </>
  )
}
