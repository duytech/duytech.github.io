import { useText } from '../../i18n.ts'
import { CodeWalkthrough } from './CodeWalkthrough.tsx'
import { autoResetEventWalkthrough, manualResetEventWalkthrough } from './walkthroughs.ts'

export function MultithreadingPage() {
  const text = useText().multithreading

  return (
    <>
      <h1>{text.title}</h1>
      <p>{text.intro}</p>
      <p>{text.animationIntro}</p>
      <section>
        <h2>AutoResetEvent</h2>
        <p>{text.autoResetDefinition}</p>
        <CodeWalkthrough walkthrough={autoResetEventWalkthrough} />
      </section>
      <section>
        <h2>ManualResetEvent</h2>
        <p>{text.manualResetDefinition}</p>
        <CodeWalkthrough walkthrough={manualResetEventWalkthrough} />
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
        <h2>{text.pitfallsHeading}</h2>
        <ul>
          {text.pitfalls.map((pitfall) => (
            <li key={pitfall}>{pitfall}</li>
          ))}
        </ul>
      </section>
    </>
  )
}
