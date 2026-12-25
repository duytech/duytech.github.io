import { useText } from '../i18n.ts'
import { createNumberFormatter, formatMeasurement } from '../utils.ts'
import { airQualityLevelFromIndex, weatherConditionFromCode, type WeatherCondition } from './weather.ts'
import type { AirQuality, CurrentWeather } from './weatherApi.ts'
import { WeatherMetric } from './WeatherMetric.tsx'

const DAY_ICONS: Record<WeatherCondition, string> = {
  clear: '☀️',
  partlyCloudy: '⛅',
  overcast: '☁️',
  fog: '🌫️',
  drizzle: '🌦️',
  rain: '🌧️',
  snow: '❄️',
  thunderstorm: '⛈️',
  unknown: '🌡️',
}

// Icons without a sun, for the conditions that show one by day.
const NIGHT_ICONS: Record<WeatherCondition, string> = {
  ...DAY_ICONS,
  clear: '🌙',
  partlyCloudy: '☁️',
  drizzle: '🌧️',
}

interface CurrentWeatherWidgetProps {
  current: CurrentWeather
  /** The highest chance over the whole day, in percent. */
  todayRainChance: number | null
  airQuality: AirQuality | undefined
}

export function CurrentWeatherWidget({ current, todayRainChance, airQuality }: CurrentWeatherWidgetProps) {
  const text = useText()
  const numberFormatter = createNumberFormatter(text.locale)

  function measurementText(value: number | null | undefined, unit: string): string {
    return formatMeasurement(value, unit, numberFormatter, text.weather.noData)
  }

  const condition = weatherConditionFromCode(current.weather_code)
  const isNight = current.is_day === 0
  const icons = isNight ? NIGHT_ICONS : DAY_ICONS
  const sky = isNight ? 'night' : condition
  const airQualityIndex = airQuality?.us_aqi ?? undefined
  const airQualityLevel = airQualityIndex === undefined ? undefined : airQualityLevelFromIndex(airQualityIndex)
  const airQualityIndexText =
    airQualityIndex === undefined ? text.weather.noData : numberFormatter.format(airQualityIndex)

  return (
    <section className="weather-widget" data-sky={sky}>
      <h2>{text.weather.currentHeading}</h2>
      <div className="weather-summary">
        <span className="weather-icon" aria-hidden="true">
          {icons[condition]}
        </span>
        <div>
          <p className="weather-temperature">{measurementText(current.temperature_2m, '°C')}</p>
          <p className="weather-condition">{text.weather.conditions[condition]}</p>
          <p>
            {text.weather.feelsLike} {measurementText(current.apparent_temperature, '°C')}
          </p>
        </div>
      </div>
      <dl className="weather-metrics">
        <WeatherMetric icon="💧" label={text.weather.humidity}>
          {measurementText(current.relative_humidity_2m, '%')}
        </WeatherMetric>
        <WeatherMetric icon="☔" label={text.weather.todayRainChance}>
          {measurementText(todayRainChance, '%')}
        </WeatherMetric>
        <WeatherMetric icon="💨" label={text.weather.wind}>
          {measurementText(current.wind_speed_10m, 'km/h')}
        </WeatherMetric>
        <WeatherMetric icon="😷" label="PM2.5">
          {measurementText(airQuality?.pm2_5, 'µg/m³')}
        </WeatherMetric>
        <WeatherMetric icon="🍃" label={text.weather.airQualityIndex}>
          {airQualityIndexText}{' '}
          {airQualityLevel && (
            <span className="air-quality-badge" data-level={airQualityLevel}>
              {text.weather.airQualityLevels[airQualityLevel]}
            </span>
          )}
        </WeatherMetric>
      </dl>
    </section>
  )
}
