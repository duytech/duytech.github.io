import { CodeBlock } from '../../components/CodeBlock.tsx'
import { TextList } from '../../components/TextList.tsx'
import { TextTable } from '../../components/TextTable.tsx'
import { useText } from '../../i18n.ts'
import { createJwtCode, createSessionCode, jwtContent, readSessionCode, revokeSessionsCode, validateJwtCode } from './codeExamples.ts'

export function SessionCookieJwtPage() {
  const text = useText().sessionCookieJwtLesson

  return (
    <>
      <h1>{text.title}</h1>
      <p>{text.intro}</p>
      <p>{text.cookieIntro}</p>
      <section>
        <h2>{text.sessionHeading}</h2>
        <p>{text.sessionAnalogy}</p>
        <p>{text.createSessionLabel}:</p>
        <CodeBlock label={text.createSessionLabel} language="csharp" code={createSessionCode} />
        <p>{text.createSessionNote}</p>
        <p>{text.readSessionLabel}:</p>
        <CodeBlock label={text.readSessionLabel} language="csharp" code={readSessionCode} />
      </section>
      <section>
        <h2>{text.jwtHeading}</h2>
        <p>{text.jwtAnalogy}</p>
        <p>{text.jwtPartsIntro}</p>
        <TextList items={text.jwtParts} />
        <p>{text.createJwtLabel}:</p>
        <CodeBlock label={text.createJwtLabel} language="csharp" code={createJwtCode} />
        <p>{text.jwtContentLabel}:</p>
        <pre className="code-block" role="region" aria-label={text.jwtContentLabel} tabIndex={0}>
          {jwtContent}
        </pre>
        <p>{text.jwtReadableNote}</p>
        <p>{text.validateJwtLabel}:</p>
        <CodeBlock label={text.validateJwtLabel} language="csharp" code={validateJwtCode} />
        <p>{text.validateJwtNote}</p>
      </section>
      <section>
        <h2>{text.comparisonHeading}</h2>
        <TextTable headings={text.comparisonHeadings} rows={text.comparisonRows} />
        <p>{text.comparisonNote}</p>
      </section>
      <section>
        <h2>{text.serversHeading}</h2>
        <p>{text.serversIntro}</p>
        <TextList items={text.serversOptions} />
      </section>
      <section>
        <h2>{text.sendingHeading}</h2>
        <p>{text.sendingIntro}</p>
        <TextTable headings={text.sendingHeadings} rows={text.sendingRows} />
        <p>{text.cookieOptionsIntro}</p>
        <ul>
          {text.cookieOptions.map((option) => (
            <li key={option.name}>
              <strong>{option.name}</strong>: {option.detail}
            </li>
          ))}
        </ul>
        <p>{text.aspNetCookieNote}</p>
      </section>
      <section>
        <h2>{text.mobileHeading}</h2>
        <p>{text.mobileIntro}</p>
        <TextList items={text.mobileNotes} />
      </section>
      <section>
        <h2>{text.revokeHeading}</h2>
        <p>{text.revokeSessionIntro}</p>
        <CodeBlock label={`Code: ${text.revokeHeading}`} language="csharp" code={revokeSessionsCode} />
        <p>{text.revokeSessionNote}</p>
        <p>{text.revokeJwtIntro}</p>
        <TextList items={text.revokeJwtSteps} />
      </section>
      <section>
        <h2>{text.chooseHeading}</h2>
        <TextList items={text.choices} />
      </section>
      <section>
        <h2>{text.summaryHeading}</h2>
        <TextList items={text.summary} />
      </section>
    </>
  )
}
