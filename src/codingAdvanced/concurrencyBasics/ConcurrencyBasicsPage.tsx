import { CodeBlock } from '../../components/CodeBlock.tsx'
import { useLang, useText } from '../../i18n.ts'
import { concepts } from './concepts.ts'
import { scenarios } from './scenarios.ts'
import { Simulation } from './Simulation.tsx'
import { Timeline } from './Timeline.tsx'

export function ConcurrencyBasicsPage() {
  const { lang } = useLang()
  const text = useText().concurrencyBasics

  return (
    <>
      <h1>{text.title}</h1>
      <p>{text.intro}</p>
      <Simulation />
      {concepts.map((concept) => (
        <section key={concept.title}>
          <h2>{concept.title}</h2>
          <p>{concept.definition[lang]}</p>
          <p>
            <strong>{text.exampleLabel}:</strong> {concept.example[lang]}
          </p>
          <Timeline scenario={scenarios[concept.scenarioId]} />
          <p>
            <strong>{text.toolsLabel}:</strong> {concept.tools.join(', ')}
          </p>
          <CodeBlock label={`Code: ${concept.title}`} language="csharp" code={concept.code} />
          <p>{concept.codeNote[lang]}</p>
          {concept.scenarioId === 'concurrent' && (
            <p>
              {text.threadNote}
              <br />
              <a href="#threads-and-parallelism">{text.threadHeading}</a>
            </p>
          )}
        </section>
      ))}
      <section id="threads-and-parallelism">
        <h2>{text.threadHeading}</h2>
        <p>{text.threadIntro}</p>
        <ul>
          {text.threadCases.map((threadCase) => (
            <li key={threadCase}>{threadCase}</li>
          ))}
        </ul>
        <p>{text.threadSummary}</p>
      </section>
      <section>
        <h2>{text.chooseHeading}</h2>
        <ul>
          {text.choices.map((choice) => (
            <li key={choice}>{choice}</li>
          ))}
        </ul>
      </section>
    </>
  )
}
