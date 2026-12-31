import { useEffect, useState } from 'react'
import { highlightCode } from '../../components/highlightCode.ts'
import { useLang, useText } from '../../i18n.ts'
import { outputLineNumber, workerStatesAt, type Walkthrough } from './walkthroughs.ts'
import './CodeWalkthrough.css'

const STEP_MILLISECONDS = 1800

interface CodeWalkthroughProps {
  walkthrough: Walkthrough
}

export function CodeWalkthrough({ walkthrough }: CodeWalkthroughProps) {
  const { lang } = useLang()
  const text = useText().multithreading
  const [stepIndex, setStepIndex] = useState(0)
  const [playRequested, setPlayRequested] = useState(false)

  const { steps, title } = walkthrough
  const currentStep = steps[stepIndex]
  const lastStepIndex = steps.length - 1
  const isLastStep = stepIndex === lastStepIndex
  const isPlaying = playRequested && !isLastStep
  const workerStates = workerStatesAt(walkthrough, stepIndex)
  const highlightedHtml = highlightCode(walkthrough.code, 'csharp')
  const codeLines = highlightedHtml.split('<br>')

  useEffect(() => {
    if (!isPlaying) {
      return
    }
    const stepTimer = setTimeout(() => setStepIndex(stepIndex + 1), STEP_MILLISECONDS)

    return () => clearTimeout(stepTimer)
  }, [isPlaying, stepIndex])

  function goToStep(newStepIndex: number) {
    setPlayRequested(false)
    setStepIndex(newStepIndex)
  }

  function togglePlaying() {
    if (isLastStep) {
      setStepIndex(0)
    }
    setPlayRequested(!isPlaying)
  }

  return (
    <div className="walkthrough" role="group" aria-label={`${text.animationLabel}: ${title}`}>
      <div className="walkthrough-controls">
        <button type="button" className="run-button" onClick={togglePlaying}>
          {isPlaying ? text.pause : text.run}
        </button>
        <button type="button" className="run-button" disabled={stepIndex === 0} onClick={() => goToStep(stepIndex - 1)}>
          {text.previousStep}
        </button>
        <button type="button" className="run-button" disabled={isLastStep} onClick={() => goToStep(stepIndex + 1)}>
          {text.nextStep}
        </button>
      </div>
      <p className="walkthrough-note" aria-live="polite">
        <strong>
          {text.step} {stepIndex + 1}/{steps.length}:
        </strong>{' '}
        {currentStep.note[lang]}
      </p>
      <p className="walkthrough-legend">
        <span data-thread="main">{text.mainThread}</span>
        <span data-thread="worker">{text.workerThread}</span>
      </p>
      <div className="walkthrough-columns">
        <div className="walkthrough-status">
          <p>
            <strong>{text.gate}:</strong> {currentStep.gateOpen ? text.gateOpen : text.gateClosed}
          </p>
          <ul>
            {workerStates.map((workerState, workerIndex) => {
              const workerName = `Worker ${workerIndex + 1}`

              return (
                <li key={workerName}>
                  {workerName}: {text.workerStates[workerState]}
                </li>
              )
            })}
          </ul>
          <p>
            <strong>Output</strong>
          </p>
          {steps.map((step, outputStepIndex) => {
            if (!step.output) {
              return null
            }

            // Lines that are not printed yet keep their space, so the page does not jump.
            return (
              <button
                key={step.output}
                type="button"
                className="walkthrough-output"
                style={{ visibility: outputStepIndex <= stepIndex ? 'visible' : 'hidden' }}
                aria-current={outputStepIndex === stepIndex}
                onClick={() => goToStep(outputStepIndex)}
              >
                <code>{step.output}</code>
                <span>
                  {text.line} {outputLineNumber(step)}
                </span>
              </button>
            )
          })}
        </div>
        <ol className="walkthrough-code" aria-label={`Code: ${title}`}>
          {codeLines.map((lineHtml, lineIndex) => {
            const lineNumber = lineIndex + 1
            let activeThread: string | undefined
            if (lineNumber === currentStep.mainLine) {
              activeThread = 'main'
            } else if (lineNumber === currentStep.workerLine) {
              activeThread = 'worker'
            }

            return (
              <li key={lineNumber} data-thread={activeThread}>
                <code dangerouslySetInnerHTML={{ __html: lineHtml }} />
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
