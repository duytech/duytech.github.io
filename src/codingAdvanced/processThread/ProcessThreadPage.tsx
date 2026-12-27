import { Link } from 'react-router'
import { CodeBlock } from '../../components/CodeBlock.tsx'
import { useText } from '../../i18n.ts'
import { processCode, sharedMemoryReaderCode, sharedMemoryWriterCode, threadCode } from './codeExamples.ts'
import { MemoryDiagram } from './MemoryDiagram.tsx'

export function ProcessThreadPage() {
  const { processThread: text, concurrencyBasics } = useText()

  return (
    <>
      <h1>{text.title}</h1>
      <p>{text.intro}</p>
      <p>{text.analogy}</p>
      <section>
        <h2>{text.diagramHeading}</h2>
        <MemoryDiagram />
      </section>
      <section>
        <h2>Process</h2>
        <p>{text.processDefinition}</p>
        <CodeBlock label="Code: Process" language="csharp" code={processCode} />
        <p>{text.processCodeNote}</p>
        <h3>{text.sharedMemoryHeading}</h3>
        <p>{text.sharedMemoryIntro}</p>
        <h4>Process A</h4>
        <CodeBlock label="Code: Process A" language="csharp" code={sharedMemoryWriterCode} />
        <h4>Process B</h4>
        <CodeBlock label="Code: Process B" language="csharp" code={sharedMemoryReaderCode} />
        <p>{text.sharedMemoryNote}</p>
      </section>
      <section>
        <h2>Thread</h2>
        <p>{text.threadDefinition}</p>
        <CodeBlock label="Code: Thread" language="csharp" code={threadCode} />
        <p>{text.threadCodeNote}</p>
      </section>
      <section>
        <h2>{text.comparisonHeading}</h2>
        <div className="table-scroll">
          <table className="comparison-table">
            <thead>
              <tr>
                <th scope="col">{text.aspectLabel}</th>
                <th scope="col">Process</th>
                <th scope="col">Thread</th>
              </tr>
            </thead>
            <tbody>
              {text.comparisonRows.map((row) => (
                <tr key={row.aspect}>
                  <th scope="row">{row.aspect}</th>
                  <td>{row.process}</td>
                  <td>{row.thread}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2>{text.chooseHeading}</h2>
        <ul>
          {text.choices.map((choice) => (
            <li key={choice}>{choice}</li>
          ))}
        </ul>
      </section>
      <section>
        <h2>{text.browserHeading}</h2>
        <p>{text.browserIntro}</p>
        <ul>
          {text.browserReasons.map((reason) => (
            <li key={reason.name}>
              <strong>{reason.name}</strong>: {reason.detail}
            </li>
          ))}
        </ul>
        <p>{text.browserCost}</p>
        <p>{text.browserSummary}</p>
      </section>
      <p>
        {text.nextLesson}: <Link to="/coding-advanced/concurrency-parallelism-async">{concurrencyBasics.title}</Link>
      </p>
    </>
  )
}
