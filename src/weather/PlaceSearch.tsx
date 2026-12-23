import { useId, useState, type SubmitEvent } from 'react'
import { useLang, useText } from '../i18n.ts'
import { LocationButton } from './LocationButton.tsx'
import type { Place } from './weather.ts'
import { searchPlaces } from './weatherApi.ts'

type SearchStatus = 'idle' | 'searching' | 'notFound' | 'failed'

interface PlaceSearchProps {
  onChoose: (place: Place) => void
}

export function PlaceSearch({ onChoose }: PlaceSearchProps) {
  const text = useText()
  const { lang } = useLang()
  const id = useId()
  const [name, setName] = useState('')
  const [status, setStatus] = useState<SearchStatus>('idle')
  const [foundPlaces, setFoundPlaces] = useState<Place[]>([])

  async function search(event: SubmitEvent) {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      return
    }
    setStatus('searching')
    setFoundPlaces([])
    try {
      const places = await searchPlaces(trimmedName, lang)
      setFoundPlaces(places)
      setStatus(places.length > 0 ? 'idle' : 'notFound')
    } catch {
      setStatus('failed')
    }
  }

  function choosePlace(place: Place) {
    setName('')
    setFoundPlaces([])
    onChoose(place)
  }

  return (
    <form className="salary-form" onSubmit={search}>
      <div className="field">
        <label htmlFor={id}>{text.weather.placeLabel}</label>
        <input id={id} type="search" value={name} onChange={(event) => setName(event.target.value)} />
        <div className="date-shortcuts">
          <button type="submit" disabled={status === 'searching'}>
            {text.weather.search}
          </button>
          <LocationButton onChoose={onChoose} />
        </div>
        <span className="hint" role="status">
          {status !== 'idle' && text.weather.searchStatus[status]}
        </span>
        {foundPlaces.length > 0 && (
          <div className="date-shortcuts" role="group" aria-label={text.weather.foundPlaces}>
            {foundPlaces.map((place) => (
              <button key={`${place.latitude},${place.longitude}`} type="button" onClick={() => choosePlace(place)}>
                {place.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </form>
  )
}
