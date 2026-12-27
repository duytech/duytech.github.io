import { Link } from 'react-router'
import { questions } from './questions.ts'
import { useText } from '../i18n.ts'

export function SpotTheBugPage() {
  const text = useText()

  return (
    <>
      <h1>{text.spotTheBugTitle}</h1>
      <ol>
        {questions.map((question) => (
          <li key={question.id}>
            <Link to={`/spot-the-bug/${question.id}`}>{question.title}</Link>
          </li>
        ))}
      </ol>
    </>
  )
}
