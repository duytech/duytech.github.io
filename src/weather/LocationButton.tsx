import { useState } from 'react'
import { useText } from '../i18n.ts'
import { roundCoordinate, type Place } from './weather.ts'

type LocationStatus = 'idle' | 'locating' | 'denied' | 'failed'

interface LocationButtonProps {
  onChoose: (place: Place) => void
}

export function LocationButton({ onChoose }: LocationButtonProps) {
  const text = useText()
  const [status, setStatus] = useState<LocationStatus>('idle')

  function choosePosition(position: GeolocationPosition) {
    const latitude = roundCoordinate(position.coords.latitude)
    const longitude = roundCoordinate(position.coords.longitude)
    setStatus('idle')
    onChoose({ latitude, longitude })
  }

  function showError(error: GeolocationPositionError) {
    const isDenied = error.code === error.PERMISSION_DENIED
    setStatus(isDenied ? 'denied' : 'failed')
  }

  function locate() {
    setStatus('locating')
    navigator.geolocation.getCurrentPosition(choosePosition, showError, { timeout: 10_000 })
  }

  return (
    <>
      <button type="button" disabled={status === 'locating'} onClick={locate}>
        {text.weather.myLocation}
      </button>
      <span className="hint" role="status">
        {status !== 'idle' && text.weather.locationStatus[status]}
      </span>
    </>
  )
}
