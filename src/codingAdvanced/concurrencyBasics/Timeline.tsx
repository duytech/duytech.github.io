import { useLang, useText } from '../../i18n.ts'
import { TIMELINE_DURATION, totalDuration, type Scenario } from './scenarios.ts'
import './Timeline.css'

interface TimelineProps {
  scenario: Scenario
  playing?: boolean
}

function toPercent(duration: number): string {
  const percent = (duration / TIMELINE_DURATION) * 100

  return `${percent}%`
}

export function Timeline({ scenario, playing = false }: TimelineProps) {
  const { lang } = useLang()
  const text = useText().concurrencyBasics
  const title = scenario.title[lang]

  return (
    <figure className="timeline">
      <div className="timeline-lanes" role="img" aria-label={`Timeline: ${title}`}>
        {scenario.lanes.map((lane) => (
          <div className="timeline-lane" key={lane.label}>
            <span>{lane.label}</span>
            <div className={playing ? 'timeline-track playing' : 'timeline-track'}>
              {lane.segments.map((segment) => (
                <span
                  key={segment.start}
                  className="timeline-segment"
                  data-task={segment.task}
                  data-kind={segment.kind}
                  style={{ left: toPercent(segment.start), width: toPercent(segment.duration) }}
                >
                  {segment.task}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <figcaption>
        {scenario.description[lang]}{' '}
        <strong>
          {text.total}: {totalDuration(scenario)} {text.timeUnits}
        </strong>
      </figcaption>
    </figure>
  )
}
