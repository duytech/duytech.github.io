import { expect, test } from 'vitest'
import { autoResetEventWalkthrough, manualResetEventWalkthrough, outputLineNumber, workerStatesAt } from '../../src/codingAdvanced/multithreading/walkthroughs'

const walkthroughs = [autoResetEventWalkthrough, manualResetEventWalkthrough]

function codeLineAt(code: string, lineNumber: number | undefined): string {
  const codeLines = code.split('\n')

  return codeLines[Number(lineNumber) - 1]
}

test.each(walkthroughs)('$title: every output points at the line that prints it', ({ code, steps }) => {
  const outputSteps = steps.filter((step) => step.output)

  for (const step of outputSteps) {
    const expectedText = step.mainLine ? step.output!.replace(/\d$/, '') : '{workerName} passes'
    const codeLine = codeLineAt(code, outputLineNumber(step))
    expect(codeLine).toContain('Console.WriteLine')
    expect(codeLine).toContain(expectedText)
  }
})

test.each(walkthroughs)('$title: the gate opens on Set() and waiting workers stand on WaitOne()', ({ code, steps }) => {
  let wasOpen = false

  for (const step of steps) {
    if (step.gateOpen && !wasOpen) {
      expect(codeLineAt(code, step.mainLine)).toContain('.Set()')
    }
    if (step.mainLine && step.workerLine) {
      expect(codeLineAt(code, step.workerLine)).toContain('.WaitOne()')
    }
    wasOpen = step.gateOpen
  }
})

test.each([
  { walkthrough: autoResetEventWalkthrough, stepIndex: 0, expectedStates: ['notStarted', 'notStarted', 'notStarted'] },
  { walkthrough: autoResetEventWalkthrough, stepIndex: 4, expectedStates: ['waiting', 'passed', 'waiting'] },
  { walkthrough: manualResetEventWalkthrough, stepIndex: 11, expectedStates: ['passed', 'passed', 'passed', 'passed', 'waiting'] },
])('$walkthrough.title: worker states at step $stepIndex', ({ walkthrough, stepIndex, expectedStates }) => {
  expect(workerStatesAt(walkthrough, stepIndex)).toEqual(expectedStates)
})
