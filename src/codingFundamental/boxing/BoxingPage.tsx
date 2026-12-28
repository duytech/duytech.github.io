import { CodeBlock } from '../../components/CodeBlock.tsx'
import { useText } from '../../i18n.ts'
import { integerBoxCode, runtimeBoxingCode } from './codeExamples.ts'

// Copied from a real run on .NET 11.
const runtimeBoxingOutput = `number: 100
boxedNumber: 42
InvalidCastException: the box holds an int, not a long`

const integerBoxOutput = `number: 100
box: 42`

export function BoxingPage() {
  const text = useText().boxingLesson

  return (
    <>
      <h1>{text.title}</h1>
      <p>{text.intro}</p>
      <p>{text.analogy}</p>
      <section>
        <h2>{text.runtimeHeading}</h2>
        <p>{text.runtimeIntro}</p>
        <CodeBlock label={`Code: ${text.runtimeHeading}`} language="csharp" code={runtimeBoxingCode} />
        <p>{text.outputLabel}:</p>
        <pre className="code-block" role="region" aria-label={`${text.outputLabel}: ${text.runtimeHeading}`} tabIndex={0}>
          {runtimeBoxingOutput}
        </pre>
        <p>{text.runtimeNote}</p>
      </section>
      <section>
        <h2>{text.customHeading}</h2>
        <p>{text.customIntro}</p>
        <CodeBlock label={`Code: ${text.customHeading}`} language="csharp" code={integerBoxCode} />
        <p>{text.outputLabel}:</p>
        <pre className="code-block" role="region" aria-label={`${text.outputLabel}: ${text.customHeading}`} tabIndex={0}>
          {integerBoxOutput}
        </pre>
        <p>{text.customNote}</p>
      </section>
      <section>
        <h2>{text.comparisonHeading}</h2>
        <div className="table-scroll">
          <table className="comparison-table">
            <thead>
              <tr>
                <th scope="col">{text.aspectLabel}</th>
                <th scope="col">IntegerBox</th>
                <th scope="col">{text.runtimeLabel}</th>
              </tr>
            </thead>
            <tbody>
              {text.comparisonRows.map((row) => (
                <tr key={row.aspect}>
                  <th scope="row">{row.aspect}</th>
                  <td>{row.custom}</td>
                  <td>{row.runtime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2>{text.costHeading}</h2>
        <ul>
          {text.costs.map((cost) => (
            <li key={cost}>{cost}</li>
          ))}
        </ul>
      </section>
    </>
  )
}
