import { useText } from '../i18n.ts'
import { createNumberFormatter, formatMeasurement } from '../utils.ts'
import {
  airQualityLevelFromFineDust,
  airQualityLevelFromIndex,
  feelsLikeLevelFromTemperature,
  humidityLevelFromPercent,
  rainChanceLevelFromPercent,
  weatherConditionFromCode,
  windLevelFromSpeed,
  type AirQualityLevel,
  type WeatherCondition,
} from './weather.ts'
import type { AirQuality, CurrentWeather } from './weatherApi.ts'
import { WeatherMetric } from './WeatherMetric.tsx'
import './CurrentWeatherWidget.css'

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

function AirQualityBadge({ level }: { level: AirQualityLevel }) {
  const text = useText()

  return (
    <span className="air-quality-badge" data-level={level}>
      {text.weather.airQualityLevels[level]}
    </span>
  )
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

  /** E.g. "6.2 km/h · Light". */
  function describedMeasurementText<Level extends string>(
    value: number | null,
    unit: string,
    levelFromValue: (value: number) => Level,
    levelTexts: Record<Level, string>,
  ): string {
    const valueText = measurementText(value, unit)
    if (value === null) {
      return valueText
    }
    const level = levelFromValue(value)

    return `${valueText} · ${levelTexts[level]}`
  }

  const condition = weatherConditionFromCode(current.weather_code)
  const isNight = current.is_day === 0
  const icons = isNight ? NIGHT_ICONS : DAY_ICONS
  const sky = isNight ? 'night' : condition
  const fineDust = airQuality?.pm2_5 ?? undefined
  const fineDustLevel = fineDust === undefined ? undefined : airQualityLevelFromFineDust(fineDust)
  const airQualityIndex = airQuality?.us_aqi ?? undefined
  const airQualityLevel = airQualityIndex === undefined ? undefined : airQualityLevelFromIndex(airQualityIndex)
  const airQualityIndexText =
    airQualityIndex === undefined ? text.weather.noData : numberFormatter.format(airQualityIndex)

  const feelsLikeText = describedMeasurementText(
    current.apparent_temperature,
    '°C',
    feelsLikeLevelFromTemperature,
    text.weather.feelsLikeLevels,
  )
  const humidityText = describedMeasurementText(
    current.relative_humidity_2m,
    '%',
    humidityLevelFromPercent,
    text.weather.humidityLevels,
  )
  const rainChanceText = describedMeasurementText(
    todayRainChance,
    '%',
    rainChanceLevelFromPercent,
    text.weather.rainChanceLevels,
  )
  const windText = describedMeasurementText(
    current.wind_speed_10m,
    'km/h',
    windLevelFromSpeed,
    text.weather.windLevels,
  )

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
            {text.weather.feelsLike} {feelsLikeText}
          </p>
        </div>
      </div>
      <dl className="weather-metrics">
        <WeatherMetric icon="💧" label={text.weather.humidity}>
          {humidityText}
        </WeatherMetric>
        <WeatherMetric icon="☔" label={text.weather.todayRainChance}>
          {rainChanceText}
        </WeatherMetric>
        <WeatherMetric icon="💨" label={text.weather.wind}>
          {windText}
        </WeatherMetric>
        <WeatherMetric icon="😷" label="PM2.5">
          {measurementText(fineDust, 'µg/m³')} {fineDustLevel && <AirQualityBadge level={fineDustLevel} />}
        </WeatherMetric>
        <WeatherMetric icon="🍃" label={text.weather.airQualityIndex}>
          {airQualityIndexText} {airQualityLevel && <AirQualityBadge level={airQualityLevel} />}
        </WeatherMetric>
      </dl>
    </section>
  )
}
