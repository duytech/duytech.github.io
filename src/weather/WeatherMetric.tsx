import type { ReactNode } from 'react'
import './WeatherMetric.css'

interface WeatherMetricProps {
  icon: string
  label: string
  children: ReactNode
}

export function WeatherMetric({ icon, label, children }: WeatherMetricProps) {
  return (
    <div className="weather-metric">
      <dt>
        <span aria-hidden="true">{icon}</span> {label}
      </dt>
      <dd>{children}</dd>
    </div>
  )
}
