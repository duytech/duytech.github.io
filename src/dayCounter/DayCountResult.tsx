import { useText } from '../i18n.ts'
import { ResultRow } from '../components/ResultRow.tsx'
import { createNumberFormatter } from '../utils.ts'

interface DayCountResultProps {
  /** Signed: negative when the end date is before the start date. Undefined while a date is empty. */
  days: number | undefined
}

export function DayCountResult({ days }: DayCountResultProps) {
  const text = useText()
  if (days === undefined) {
    return <p className="hint">{text.enterDayCounter}</p>
  }

  const numberFormatter = createNumberFormatter(text.locale)
  const absoluteDays = Math.abs(days)
  const wholeWeeks = Math.floor(absoluteDays / 7)
  const remainingDays = absoluteDays % 7
  const wholeWeeksText = numberFormatter.format(wholeWeeks)
  const remainingDaysText = numberFormatter.format(remainingDays)
  const weeksFilledIn = text.weeksAndDays.replace('{weeks}', wholeWeeksText)
  const weeksAndDaysText = weeksFilledIn.replace('{days}', remainingDaysText)
  const totalDaysText = numberFormatter.format(days)

  return (
    <div className="salary-results" aria-live="polite">
      <section>
        <table>
          <tbody>
            <ResultRow label={text.weeksAndDaysLabel} value={weeksAndDaysText} />
            <ResultRow label={text.totalDays} value={totalDaysText} total />
          </tbody>
        </table>
      </section>
    </div>
  )
}
