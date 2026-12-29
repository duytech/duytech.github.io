import { Fragment } from 'react'
import { Link } from 'react-router'
import { questionGroups, questions } from './questions.ts'
import { useText } from '../i18n.ts'

export function SpotTheBugPage() {
  const text = useText()

  return (
    <>
      <h1>{text.spotTheBugTitle}</h1>
      {questionGroups.map((group) => {
        const groupQuestions = questions.filter((question) => question.group === group)

        return (
          <Fragment key={group}>
            <h2>{group}</h2>
            <ol aria-label={group}>
              {groupQuestions.map((question) => (
                <li key={question.id}>
                  <Link to={`/spot-the-bug/${question.id}`}>{question.title}</Link>
                </li>
              ))}
            </ol>
          </Fragment>
        )
      })}
    </>
  )
}
