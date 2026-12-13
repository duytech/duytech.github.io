import { useText } from '../i18n.ts'
import { ResultRow } from '../components/ResultRow.tsx'

interface DayCountResultProps {
  /** Signed: negative when the end date is before the start date. */
  days: number
}

export function DayCountResult({ days }: DayCountResultProps) {
  const text = useText()
  const number = new Intl.NumberFormat(text.locale)
  const absoluteDays = Math.abs(days)
  const wholeWeeks = Math.floor(absoluteDays / 7)
  const remainingDays = absoluteDays % 7
  const weeksAndDays = text.weeksAndDays
    .replace('{weeks}', number.format(wholeWeeks))
    .replace('{days}', number.format(remainingDays))

  return (
    <div className="salary-results" aria-live="polite">
      <section>
        <table>
          <tbody>
            <ResultRow label={text.weeksAndDaysLabel} value={weeksAndDays} />
            <ResultRow label={text.totalDays} value={number.format(days)} total />
          </tbody>
        </table>
      </section>
    </div>
  )
}
