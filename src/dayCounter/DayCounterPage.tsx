import { useId, useState } from 'react'
import { DayCountResult } from './DayCountResult.tsx'
import { HolidayButtons } from './HolidayButtons.tsx'
import { countDays, todayIsoDate } from './dayCounter.ts'
import { useText } from '../i18n.ts'

export function DayCounterPage() {
  const text = useText()
  const startDateId = useId()
  const endDateId = useId()
  const [startDate, setStartDate] = useState(todayIsoDate)
  const [endDate, setEndDate] = useState(todayIsoDate)
  const [includeEndDay, setIncludeEndDay] = useState(true)

  const days = startDate && endDate ? countDays(startDate, endDate, includeEndDay) : undefined
  const today = todayIsoDate()

  function chooseHoliday(date: string) {
    setEndDate(date)
    // Counting to a holiday means counting from today unless a start date was picked.
    if (!startDate) {
      setStartDate(today)
    }
  }

  return (
    <>
      <h1>{text.dayCounterTitle}</h1>

      <form className="salary-form" onSubmit={(event) => event.preventDefault()}>
        <div className="field">
          <label htmlFor={startDateId}>{text.startDateLabel}</label>
          <input id={startDateId} type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
        </div>
        <div className="field">
          <label htmlFor={endDateId}>{text.endDateLabel}</label>
          <input id={endDateId} type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          <HolidayButtons today={today} selectedDate={endDate} onChoose={chooseHoliday} />
        </div>
        <div className="field checkbox-field">
          <label>
            <input type="checkbox" checked={includeEndDay} onChange={(event) => setIncludeEndDay(event.target.checked)} />
            {text.includeEndDayLabel}
          </label>
        </div>
      </form>

      {days !== undefined ? (
        <DayCountResult days={days} />
      ) : (
        <p className="hint">{text.enterDayCounter}</p>
      )}
    </>
  )
}
