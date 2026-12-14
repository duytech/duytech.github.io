import { useState } from 'react'
import { DateField } from './DateField.tsx'
import { DayCountResult } from './DayCountResult.tsx'
import { HolidayButtons } from './HolidayButtons.tsx'
import { IncludeEndDayField } from './IncludeEndDayField.tsx'
import { countDays, todayIsoDate } from './dayCounter.ts'
import { useText } from '../i18n.ts'

export function DayCounterPage() {
  const text = useText()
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
        <DateField label={text.startDateLabel} value={startDate} onChange={setStartDate} />
        <DateField label={text.endDateLabel} value={endDate} onChange={setEndDate}>
          <HolidayButtons today={today} selectedDate={endDate} onChoose={chooseHoliday} />
        </DateField>
        <IncludeEndDayField value={includeEndDay} onChange={setIncludeEndDay} />
      </form>

      <DayCountResult days={days} />
    </>
  )
}
