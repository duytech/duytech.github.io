import { ResultRow } from '../components/ResultRow.tsx'
import { calculateCagr } from './cagr.ts'
import { useText } from '../i18n.ts'
import { createPercentFormatter } from '../utils.ts'

interface CagrBreakdownProps {
  /** Undefined while the field is empty. */
  startValue: number | undefined
  /** Undefined while the field is empty. */
  endValue: number | undefined
  /** Number of periods, as typed. */
  periods: string
}

export function CagrBreakdown({ startValue, endValue, periods }: CagrBreakdownProps) {
  const text = useText()
  const periodCount = Number(periods)
  const isInputValid = startValue && endValue !== undefined && periods !== '' && periodCount > 0
  if (!isInputValid) {
    return <p className="hint">{text.enterCagr}</p>
  }

  const result = calculateCagr(startValue, endValue, periodCount)
  const percentFormatter = createPercentFormatter(text.locale, 2)

  return (
    <div className="salary-results" aria-live="polite">
      <section>
        <table>
          <tbody>
            <ResultRow label={text.totalGrowth} value={percentFormatter.format(result.totalGrowth)} />
            <ResultRow label={text.cagrResult} value={percentFormatter.format(result.cagr)} total />
          </tbody>
        </table>
      </section>
    </div>
  )
}
