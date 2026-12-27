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

  const code = typeof question.code === 'string' ? question.code : question.code[lang]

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
      <CodeBlock label={`${text.questionCodeLabel}: ${question.title}`} language={question.language} code={code} />
      {question.design && (
        <>
          <h2>{text.questionDesignHeading}</h2>
          <ol>
            {question.design[lang].map((designPoint) => (
              <li key={designPoint.description}>
                {designPoint.description}
                {designPoint.steps && (
                  <ul>
                    {designPoint.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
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
