import { expect, test } from 'vitest'
import { autoResetEventWalkthrough, manualResetEventWalkthrough, outputLineNumber, workerStatesAt } from '../../src/codingAdvanced/multithreading/walkthroughs'

const walkthroughs = [autoResetEventWalkthrough, manualResetEventWalkthrough]

function codeLineAt(code: string, lineNumber: number | undefined): string {
  const codeLines = code.split('\n')

  return codeLines[Number(lineNumber) - 1]
}

test.each(walkthroughs)('$title: every output of the main thread points at the line that prints it', ({ code, steps }) => {
  const mainOutputSteps = steps.filter((step) => step.output && step.mainLine)

  expect(mainOutputSteps).not.toHaveLength(0)

  for (const step of mainOutputSteps) {
    const codeLine = codeLineAt(code, outputLineNumber(step))
    // The code prints the turn number from a variable, so leave it out.
    const outputWithoutNumber = step.output!.replace(/\d$/, '')

    expect(codeLine).toContain('Console.WriteLine')
    expect(codeLine).toContain(outputWithoutNumber)
  }
})

test.each(walkthroughs)('$title: every output of a worker points at the line that prints it', ({ code, steps }) => {
  const workerOutputSteps = steps.filter((step) => step.output && !step.mainLine)

  expect(workerOutputSteps).not.toHaveLength(0)

  for (const step of workerOutputSteps) {
    const codeLine = codeLineAt(code, outputLineNumber(step))

    expect(codeLine).toContain('Console.WriteLine')
    expect(codeLine).toContain('{workerName} passes')
  }
})

test.each(walkthroughs)('$title: the gate opens on Set()', ({ code, steps }) => {
  const openingSteps = steps.filter((step, index) => step.gateOpen && !steps[index - 1]?.gateOpen)

  expect(openingSteps).not.toHaveLength(0)

  for (const step of openingSteps) {
    const codeLine = codeLineAt(code, step.mainLine)

    expect(codeLine).toContain('.Set()')
  }
})

test.each(walkthroughs)('$title: waiting workers stand on WaitOne()', ({ code, steps }) => {
  const waitingSteps = steps.filter((step) => step.mainLine && step.workerLine)

  expect(waitingSteps).not.toHaveLength(0)

  for (const step of waitingSteps) {
    const codeLine = codeLineAt(code, step.workerLine)

    expect(codeLine).toContain('.WaitOne()')
  }
})

test.each([
  { walkthrough: autoResetEventWalkthrough, stepIndex: 0, expectedStates: ['notStarted', 'notStarted', 'notStarted'] },
  { walkthrough: autoResetEventWalkthrough, stepIndex: 4, expectedStates: ['waiting', 'passed', 'waiting'] },
  { walkthrough: manualResetEventWalkthrough, stepIndex: 11, expectedStates: ['passed', 'passed', 'passed', 'passed', 'waiting'] },
])('$walkthrough.title: worker states at step $stepIndex', ({ walkthrough, stepIndex, expectedStates }) => {
  const workerStates = workerStatesAt(walkthrough, stepIndex)

  expect(workerStates).toEqual(expectedStates)
})
