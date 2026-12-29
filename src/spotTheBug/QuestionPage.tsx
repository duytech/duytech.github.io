import { useParams } from 'react-router'
import { CodeBlock } from '../components/CodeBlock.tsx'
import { useLang, useText } from '../i18n.ts'
import { NotFoundPage } from '../notFound/NotFoundPage.tsx'
import { questions, type Point } from './questions.ts'

function PointItem({ point }: { point: Point }) {
  return (
    <li>
      {point.description}
      {point.steps && (
        <ul>
          {point.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
      )}
    </li>
  )
}

export function QuestionPage() {
  const { questionId } = useParams()
  const { lang } = useLang()
  const text = useText()
  const question = questions.find((candidate) => candidate.id === questionId)

  if (!question) {
    return <NotFoundPage />
  }

  const code = typeof question.code === 'string' ? question.code : question.code[lang]
  const answer = question.answer?.[lang]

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
      {question.csharpCode && (
        <CodeBlock label={`${text.questionCodeLabel} C#: ${question.title}`} language="csharp" code={question.csharpCode} />
      )}
      <CodeBlock label={`${text.questionCodeLabel}: ${question.title}`} language={question.language} code={code} />
      {question.design && (
        <>
          <h2>{text.questionDesignHeading}</h2>
          <ol>
            {question.design[lang].map((designPoint) => (
              <PointItem key={designPoint.description} point={designPoint} />
            ))}
          </ol>
        </>
      )}
      {question.hints && (
        <details>
          <summary>{text.questionHintsSummary}</summary>
          <ul>
            {question.hints[lang].map((hint) => (
              <li key={hint}>{hint}</li>
            ))}
          </ul>
        </details>
      )}
      {answer && (
        <details>
          <summary>{text.questionAnswerSummary}</summary>
          <ol>
            {answer.problems.map((problem) => (
              <li key={problem.title}>
                <strong>{problem.title}</strong>
                <ul>
                  <li>{text.questionConsequenceLabel}: {problem.consequence}</li>
                  <li>
                    {text.questionFixLabel}: {problem.fix}
                    {problem.fixSteps && (
                      <ol>
                        {problem.fixSteps.map((fixStep) => (
                          <li key={fixStep}>{fixStep}</li>
                        ))}
                      </ol>
                    )}
                  </li>
                  {problem.notes?.map((note) => (
                    <PointItem key={note.description} point={note} />
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          <h2>{answer.example.title}</h2>
          <p>{answer.example.introduction}</p>
          <CodeBlock label={answer.example.title} language="csharp" code={answer.example.code} />
          {answer.example.notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
          <h2>{text.questionPriorityHeading}</h2>
          <p>{answer.priority}</p>
        </details>
      )}
    </>
  )
}
