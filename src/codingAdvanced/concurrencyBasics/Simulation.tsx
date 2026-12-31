import { useState } from 'react'
import { useLang, useText } from '../../i18n.ts'
import { scenarios, type Scenario, type ScenarioId } from './scenarios.ts'
import { Timeline } from './Timeline.tsx'
import './Simulation.css'

const allScenarios = Object.values(scenarios)
const cpuScenarios = allScenarios.filter((scenario) => scenario.workload === 'cpu')
const ioScenarios = allScenarios.filter((scenario) => scenario.workload === 'io')

interface ScenarioButtonsProps {
  label: string
  options: Scenario[]
  selectedId: ScenarioId
  onSelect: (scenarioId: ScenarioId) => void
}

function ScenarioButtons({ label, options, selectedId, onSelect }: ScenarioButtonsProps) {
  const { lang } = useLang()

  return (
    <div className="scenario-buttons" role="group" aria-label={label}>
      <span>{label}</span>
      {options.map((scenario) => (
        <button key={scenario.id} type="button" aria-pressed={scenario.id === selectedId} onClick={() => onSelect(scenario.id)}>
          {scenario.title[lang]}
        </button>
      ))}
    </div>
  )
}

export function Simulation() {
  const text = useText().concurrencyBasics
  const [selectedId, setSelectedId] = useState<ScenarioId>('sequential')
  const [runCount, setRunCount] = useState(0)

  function selectScenario(scenarioId: ScenarioId) {
    setSelectedId(scenarioId)
    setRunCount(0)
  }

  // A new key remounts the timeline, which restarts its CSS animation.
  return (
    <section className="simulation" aria-label={text.simulationHeading}>
      <h2>{text.simulationHeading}</h2>
      <p>{text.simulationIntro}</p>
      <ScenarioButtons label={text.cpuWorkload} options={cpuScenarios} selectedId={selectedId} onSelect={selectScenario} />
      <ScenarioButtons label={text.ioWorkload} options={ioScenarios} selectedId={selectedId} onSelect={selectScenario} />
      <button type="button" className="run-button" onClick={() => setRunCount(runCount + 1)}>
        {text.run}
      </button>
      <Timeline key={runCount} scenario={scenarios[selectedId]} playing={runCount > 0} />
      <p className="hint">{text.legend}</p>
    </section>
  )
}
