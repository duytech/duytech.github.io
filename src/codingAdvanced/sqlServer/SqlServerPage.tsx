import { CodeBlock } from '../../components/CodeBlock.tsx'
import { useLang, useText } from '../../i18n.ts'
import {
  atomicUpdateCode,
  atomicUpdateSql,
  deadlockSteps,
  escalationOutput,
  explicitTransactionCode,
  explicitTransactionSql,
  multipleSaveCode,
  multipleSaveSql,
  retryCode,
  rowLocksOutput,
  rowLockSteps,
  rowVersionCode,
  rowVersionSql,
  singleSaveCode,
  singleSaveSql,
  type TransactionStep,
  updateLockCode,
  updateLockSql,
} from './codeExamples.ts'

interface TextListProps {
  items: string[]
}

function TextList({ items }: TextListProps) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

interface TextTableProps {
  headings: string[]
  rows: string[][]
}

function TextTable({ headings, rows }: TextTableProps) {
  return (
    <div className="table-scroll">
      <table className="comparison-table">
        <thead>
          <tr>
            {headings.map((heading) => (
              <th key={heading} scope="col">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([rowName, ...cells]) => (
            <tr key={rowName}>
              <th scope="row">{rowName}</th>
              {cells.map((cell) => (
                <td key={cell}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface TransactionStepsTableProps {
  steps: TransactionStep[]
}

function TransactionStepsTable({ steps }: TransactionStepsTableProps) {
  const { lang } = useLang()
  const text = useText().sqlServerLesson

  return (
    <div className="table-scroll">
      <table className="comparison-table">
        <thead>
          <tr>
            <th scope="col">{text.stepLabel}</th>
            <th scope="col">Transaction A</th>
            <th scope="col">Transaction B</th>
            <th scope="col">{text.resultLabel}</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((step, stepIndex) => (
            <tr key={step.result.en}>
              <th scope="row">{stepIndex + 1}</th>
              <td>{step.transactionA && <code>{step.transactionA}</code>}</td>
              <td>{step.transactionB && <code>{step.transactionB}</code>}</td>
              <td>{step.result[lang]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface CodeWithSqlProps {
  heading: string
  code: string
  sql: string
}

function CodeWithSql({ heading, code, sql }: CodeWithSqlProps) {
  const text = useText().sqlServerLesson

  return (
    <>
      <CodeBlock label={`Code: ${heading}`} language="csharp" code={code} />
      <p>{text.sqlLabel}:</p>
      <CodeBlock label={`SQL: ${heading}`} language="sql" code={sql} />
    </>
  )
}

export function SqlServerPage() {
  const text = useText().sqlServerLesson

  return (
    <>
      <h1>{text.title}</h1>
      <p>{text.intro}</p>
      <section>
        <h2>{text.statementHeading}</h2>
        <ol>
          {text.statementSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p>{text.writeIntro}</p>
        <ol>
          {text.writeSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p>{text.writeNote}</p>
      </section>
      <section>
        <h2>{text.lockTypesHeading}</h2>
        <p>{text.lockTypesIntro}</p>
        <TextTable headings={text.lockTypeHeadings} rows={text.lockTypeRows} />
        <p>{text.lockTypesNote}</p>
      </section>
      <section>
        <h2>{text.rowLockHeading}</h2>
        <p>{text.rowLockIntro}</p>
        <TransactionStepsTable steps={rowLockSteps} />
        <p>{text.rowLockOutputLabel}:</p>
        <pre className="code-block" role="region" aria-label={text.rowLockOutputLabel} tabIndex={0}>
          {rowLocksOutput}
        </pre>
        <p>{text.rowLockNote}</p>
      </section>
      <section>
        <h2>{text.tableLockHeading}</h2>
        <p>{text.tableLockIntro}</p>
        <TextList items={text.tableLockCauses} />
        <p>{text.escalationOutputLabel}:</p>
        <pre className="code-block" role="region" aria-label={text.escalationOutputLabel} tabIndex={0}>
          {escalationOutput}
        </pre>
        <p>{text.escalationNote}</p>
        <h3>{text.missingIndexHeading}</h3>
        <p>{text.missingIndexNote}</p>
      </section>
      <section>
        <h2>{text.entityFrameworkHeading}</h2>
        <p>{text.entityFrameworkIntro}</p>
        <h3>{text.singleSaveHeading}</h3>
        <CodeWithSql heading={text.singleSaveHeading} code={singleSaveCode} sql={singleSaveSql} />
        <p>{text.singleSaveNote}</p>
        <h3>{text.multipleSaveHeading}</h3>
        <CodeWithSql heading={text.multipleSaveHeading} code={multipleSaveCode} sql={multipleSaveSql} />
        <p>{text.multipleSaveNote}</p>
        <h3>{text.explicitTransactionHeading}</h3>
        <CodeWithSql heading={text.explicitTransactionHeading} code={explicitTransactionCode} sql={explicitTransactionSql} />
        <TextList items={text.explicitTransactionNotes} />
        <h3>{text.lostUpdateHeading}</h3>
        <p>{text.lostUpdateProblem}</p>
        <p>{text.lostUpdateFix}</p>
        <CodeWithSql heading={text.lostUpdateHeading} code={atomicUpdateCode} sql={atomicUpdateSql} />
        <p>{text.lostUpdateNote}</p>
        <h3>{text.updateLockHeading}</h3>
        <p>{text.updateLockIntro}</p>
        <CodeWithSql heading={text.updateLockHeading} code={updateLockCode} sql={updateLockSql} />
        <TextList items={text.updateLockNotes} />
      </section>
      <section>
        <h2>{text.isolationHeading}</h2>
        <p>{text.isolationIntro}</p>
        <TextList items={text.isolationProblems} />
        <TextTable headings={text.isolationHeadings} rows={text.isolationRows} />
        <p>{text.isolationWriteNote}</p>
        <p>{text.isolationDefaultNote}</p>
      </section>
      <section>
        <h2>Deadlock</h2>
        <p>{text.deadlockIntro}</p>
        <TransactionStepsTable steps={deadlockSteps} />
        <p>{text.deadlockAvoidIntro}</p>
        <TextList items={text.deadlockAvoidance} />
        <p>{text.retryNote}</p>
        <CodeBlock label="Code: retry" language="csharp" code={retryCode} />
      </section>
      <section>
        <h2>Optimistic concurrency</h2>
        <p>{text.optimisticIntro}</p>
        <CodeWithSql heading="Optimistic concurrency" code={rowVersionCode} sql={rowVersionSql} />
        <p>{text.optimisticNote}</p>
      </section>
      <section>
        <h2>{text.summaryHeading}</h2>
        <TextList items={text.summary} />
      </section>
    </>
  )
}
