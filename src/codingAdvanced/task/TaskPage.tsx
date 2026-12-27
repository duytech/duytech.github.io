import { Link } from 'react-router'
import { CodeBlock } from '../../components/CodeBlock.tsx'
import { useLang, useText } from '../../i18n.ts'
import { taskExamples } from './taskExamples.ts'

export function TaskPage() {
  const { lang } = useLang()
  const { taskLesson: text, concurrencyBasics } = useText()

  return (
    <>
      <h1>{text.title}</h1>
      <p>{text.intro}</p>
      <p>{text.analogy}</p>
      <section>
        <h2>{text.comparisonHeading}</h2>
        <p>{text.comparisonIntro}</p>
        <div className="table-scroll">
          <table className="comparison-table">
            <thead>
              <tr>
                <th scope="col">{text.aspectLabel}</th>
                <th scope="col">Thread</th>
                <th scope="col">Task</th>
              </tr>
            </thead>
            <tbody>
              {text.comparisonRows.map((row) => (
                <tr key={row.aspect}>
                  <th scope="row">{row.aspect}</th>
                  <td>{row.thread}</td>
                  <td>{row.task}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {taskExamples.map((example) => (
        <section key={example.id}>
          <h2>{example.title[lang]}</h2>
          <p>{example.explanation[lang]}</p>
          <CodeBlock label={`Code: ${example.title[lang]}`} language="csharp" code={example.code} />
          <p>{example.codeNote[lang]}</p>
        </section>
      ))}
      <section>
        <h2>{text.pitfallsHeading}</h2>
        <ul>
          {text.pitfalls.map((pitfall) => (
            <li key={pitfall}>{pitfall}</li>
          ))}
        </ul>
      </section>
      <p>
        {text.nextLesson}: <Link to="/coding-advanced/concurrency-parallelism-async">{concurrencyBasics.title}</Link>
      </p>
    </>
  )
}
