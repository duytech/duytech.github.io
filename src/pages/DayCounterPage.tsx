import { useId, useState } from 'react'
import { HolidayButtons } from '../components/HolidayButtons.tsx'
import { ResultRow } from '../components/ResultRow.tsx'
import { countDays, todayIsoDate } from '../dayCounter.ts'
import { useText } from '../i18n.ts'

export function DayCounterPage() {
  const text = useText()
  const startDateId = useId()
  const endDateId = useId()
  const [startDate, setStartDate] = useState(todayIsoDate)
  const [endDate, setEndDate] = useState(todayIsoDate)
  const [includeEndDay, setIncludeEndDay] = useState(true)

  const number = new Intl.NumberFormat(text.locale)
  const days = startDate && endDate ? countDays(startDate, endDate, includeEndDay) : undefined
  const absoluteDays = Math.abs(days ?? 0)
  const today = todayIsoDate()

  function chooseHoliday(date: string) {
    setEndDate(date)
    // Counting to a holiday means counting from today unless a start date was picked.
    if (!startDate) setStartDate(today)
  }

  return (
    <>
      <h1>{text.dayCounterTitle}</h1>

      <form className="salary-form" onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label htmlFor={startDateId}>{text.startDateLabel}</label>
          <input id={startDateId} type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor={endDateId}>{text.endDateLabel}</label>
          <input id={endDateId} type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          <HolidayButtons today={today} selectedDate={endDate} onChoose={chooseHoliday} />
        </div>
        <div className="field checkbox-field">
          <label>
            <input type="checkbox" checked={includeEndDay} onChange={(e) => setIncludeEndDay(e.target.checked)} />
            {text.includeEndDayLabel}
          </label>
        </div>
      </form>

      {days !== undefined ? (
        <div className="salary-results" aria-live="polite">
          <section>
            <table>
              <tbody>
                <ResultRow
                  label={text.weeksAndDaysLabel}
                  value={text.weeksAndDays
                    .replace('{weeks}', number.format(Math.floor(absoluteDays / 7)))
                    .replace('{days}', number.format(absoluteDays % 7))}
                />
                <ResultRow label={text.totalDays} value={number.format(days)} total />
              </tbody>
            </table>
          </section>
        </div>
      ) : (
        <p className="hint">{text.enterDayCounter}</p>
      )}
    </>
  )
}
