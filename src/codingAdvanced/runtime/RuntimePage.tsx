import { CodeBlock } from '../../components/CodeBlock.tsx'
import { useText } from '../../i18n.ts'
import { manyTasksCode, threadSwitchCode } from './codeExamples.ts'
import './RuntimePage.css'

// Copied from a real run on .NET 11.
const threadSwitchOutput = `1. Main starts: thread 2, pool thread: False
2. Inside Task.Run: thread 4, pool thread: True
3. After Task.Run: thread 4, pool thread: True
4. After Task.Delay: thread 4, pool thread: True`

const manyTasksOutput = `Waiting tasks: 10000
Threads the OS sees: 6`

interface StepListProps {
  steps: string[]
}

function StepList({ steps }: StepListProps) {
  return (
    <ol>
      {steps.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
  )
}

export function RuntimePage() {
  const text = useText().runtimeLesson

  return (
    <>
      <h1>{text.title}</h1>
      <p>{text.intro}</p>
      <section>
        <h2>{text.layersHeading}</h2>
        <p>{text.layersIntro}</p>
        <ol className="runtime-layers">
          {text.layers.map((layer) => (
            <li key={layer.name}>
              <strong>{layer.name}</strong>
              <br />
              {layer.role}
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2>{text.startHeading}</h2>
        <StepList steps={text.startSteps} />
      </section>
      <section>
        <h2>{text.schedulingHeading}</h2>
        <p>{text.schedulingIntro}</p>
        <ul>
          {text.threadStates.map((threadState) => (
            <li key={threadState.name}>
              <strong>{threadState.name}</strong>: {threadState.detail}
            </li>
          ))}
        </ul>
        <p>{text.schedulingSummary}</p>
      </section>
      <section>
        <h2>{text.taskHeading}</h2>
        <p>{text.taskIntro}</p>
        <h3>{text.cpuTaskHeading}</h3>
        <StepList steps={text.cpuTaskSteps} />
        <h3>{text.ioTaskHeading}</h3>
        <StepList steps={text.ioTaskSteps} />
      </section>
      <section>
        <h2>{text.threadSwitchHeading}</h2>
        <CodeBlock label={`Code: ${text.threadSwitchHeading}`} language="csharp" code={threadSwitchCode} />
        <p>{text.outputLabel}:</p>
        <pre className="code-block" role="region" aria-label={`${text.outputLabel}: ${text.threadSwitchHeading}`} tabIndex={0}>
          {threadSwitchOutput}
        </pre>
        <p>{text.threadSwitchNote}</p>
      </section>
      <section>
        <h2>{text.manyTasksHeading}</h2>
        <CodeBlock label={`Code: ${text.manyTasksHeading}`} language="csharp" code={manyTasksCode} />
        <p>{text.outputLabel}:</p>
        <pre className="code-block" role="region" aria-label={`${text.outputLabel}: ${text.manyTasksHeading}`} tabIndex={0}>
          {manyTasksOutput}
        </pre>
        <p>{text.manyTasksNote}</p>
      </section>
      <section>
        <h2>{text.summaryHeading}</h2>
        <ul>
          {text.summary.map((summaryPoint) => (
            <li key={summaryPoint}>{summaryPoint}</li>
          ))}
        </ul>
      </section>
    </>
  )
}
