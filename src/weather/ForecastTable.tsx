import { useText } from '../i18n.ts'
import { createNumberFormatter, createShortDateFormatter, formatMeasurement } from '../utils.ts'
import { weatherConditionFromCode } from './weather.ts'
import type { DailyForecast } from './weatherApi.ts'

interface ForecastTableProps {
  daily: DailyForecast
}

export function ForecastTable({ daily }: ForecastTableProps) {
  const text = useText()
  const numberFormatter = createNumberFormatter(text.locale)
  const shortDateFormatter = createShortDateFormatter(text.locale)

  function measurementText(value: number | null, unit: string): string {
    return formatMeasurement(value, unit, numberFormatter, text.weather.noData)
  }

  return (
    <section>
      <h2>{text.weather.forecastHeading}</h2>
      <div className="table-scroll">
        <table className="schedule">
          <thead>
            <tr>
              <th scope="col">{text.weather.day}</th>
              <th scope="col">{text.weather.condition}</th>
              <th scope="col">{text.weather.lowest}</th>
              <th scope="col">{text.weather.highest}</th>
              <th scope="col">{text.weather.rainChance}</th>
            </tr>
          </thead>
          <tbody>
            {daily.time.map((isoDate, dayIndex) => {
              const condition = weatherConditionFromCode(daily.weather_code[dayIndex])
              const forecastDate = new Date(isoDate)

              return (
                <tr key={isoDate}>
                  <th scope="row">{shortDateFormatter.format(forecastDate)}</th>
                  <td>{text.weather.conditions[condition]}</td>
                  <td>{measurementText(daily.temperature_2m_min[dayIndex], '°C')}</td>
                  <td>{measurementText(daily.temperature_2m_max[dayIndex], '°C')}</td>
                  <td>{measurementText(daily.precipitation_probability_max[dayIndex], '%')}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
