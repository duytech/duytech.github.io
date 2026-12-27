import { useParams } from 'react-router'
import { CodeBlock } from '../components/CodeBlock.tsx'
import { useLang, useText } from '../i18n.ts'
import { NotFoundPage } from '../notFound/NotFoundPage.tsx'
import { questions } from './questions.ts'

export function QuestionPage() {
  const { questionId } = useParams()
  const { lang } = useLang()
  const text = useText()
  const question = questions.find((candidate) => candidate.id === questionId)

  if (!question) {
    return <NotFoundPage />
  }

  return (
    <>
      <h1>{question.title}</h1>
      <p>{question.prompt[lang]}</p>
      <h2>{text.questionContextHeading}</h2>
      <ul>
        {question.context[lang].map((contextLine) => (
          <li key={contextLine}>{contextLine}</li>
        ))}
      </ul>
      <CodeBlock label={`${text.questionCodeLabel}: ${question.title}`} language={question.language} code={question.code} />
      {question.hints && (
        <>
          <h2>{text.questionHintsHeading}</h2>
          <ul>
            {question.hints[lang].map((hint) => (
              <li key={hint}>{hint}</li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
