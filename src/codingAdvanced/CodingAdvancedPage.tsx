import { Link } from 'react-router'
import { useText } from '../i18n.ts'

export function CodingAdvancedPage() {
  const text = useText()

  return (
    <>
      <h1>{text.navCodingAdvanced}</h1>
      <p>{text.codingAdvancedIntro}</p>
      <ol>
        <li>
          <Link to="/coding-advanced/process-thread">{text.processThread.title}</Link>: {text.processThread.description}
        </li>
        <li>
          <Link to="/coding-advanced/task">{text.taskLesson.title}</Link>: {text.taskLesson.description}
        </li>
        <li>
          <Link to="/coding-advanced/concurrency-parallelism-async">{text.concurrencyBasics.title}</Link>: {text.concurrencyBasics.description}
        </li>
        <li>
          <Link to="/coding-advanced/multithreading">{text.multithreading.title}</Link>: {text.multithreading.description}
        </li>
        <li>
          <Link to="/coding-advanced/os-and-dotnet-runtime">{text.runtimeLesson.title}</Link>: {text.runtimeLesson.description}
        </li>
        <li>
          <Link to="/coding-advanced/sql-server">{text.sqlServerLesson.title}</Link>: {text.sqlServerLesson.description}
        </li>
        <li>
          <Link to="/coding-advanced/session-cookie-jwt">{text.sessionCookieJwtLesson.title}</Link>: {text.sessionCookieJwtLesson.description}
        </li>
      </ol>
    </>
  )
}
