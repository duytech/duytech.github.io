import { ResultRow } from '../components/ResultRow.tsx'
import { useText } from '../i18n.ts'
import { EMPLOYEE_RATES, EMPLOYER_RATES, calculateNetSalary, type SalaryInput } from './salary.ts'
import { TaxBracketTable } from './TaxBracketTable.tsx'

interface SalaryBreakdownProps extends Omit<SalaryInput, 'gross'> {
  /** Undefined while the gross field is empty. */
  gross: number | undefined
}

export function SalaryBreakdown({ gross, insuranceBase, region, dependents, allInclusive }: SalaryBreakdownProps) {
  const text = useText()
  if (!gross) {
    return <p className="hint">{text.enterGross}</p>
  }

  const result = calculateNetSalary({ gross, insuranceBase, region, dependents, allInclusive })
  const money = new Intl.NumberFormat(text.locale, { style: 'currency', currency: 'VND' })
  const percent = new Intl.NumberFormat(text.locale, { style: 'percent', maximumFractionDigits: 1 })
  // All-inclusive: employer insurance is already inside gross, so it is not added on top.
  const plus = allInclusive ? '' : '+'

  return (
    <div className="salary-results" aria-live="polite">
      <section>
        <h2>{text.employeeHeading}</h2>
        <table>
          <tbody>
            <ResultRow label={text.gross} value={money.format(result.gross)} />
            <ResultRow label={`${text.bhxh} (${percent.format(EMPLOYEE_RATES.bhxh)})`} value={`−${money.format(result.employee.bhxh)}`} />
            <ResultRow label={`${text.bhyt} (${percent.format(EMPLOYEE_RATES.bhyt)})`} value={`−${money.format(result.employee.bhyt)}`} />
            <ResultRow label={`${text.bhtn} (${percent.format(EMPLOYEE_RATES.bhtn)})`} value={`−${money.format(result.employee.bhtn)}`} />
            {allInclusive && (
              <ResultRow
                label={`${text.employerInsurance} (${percent.format(EMPLOYER_RATES.bhxh + EMPLOYER_RATES.bhyt + EMPLOYER_RATES.bhtn)})`}
                value={`−${money.format(result.employer.total)}`}
              />
            )}
            <ResultRow label={text.deduction} value={money.format(result.deduction)} muted />
            <ResultRow label={text.taxableIncome} value={money.format(result.taxableIncome)} muted />
            <ResultRow label={text.tax} value={`−${money.format(result.tax)}`} />
            <ResultRow label={text.net} value={money.format(result.net)} total />
          </tbody>
        </table>
      </section>
      <TaxBracketTable brackets={result.taxBrackets} money={money} percent={percent} />
      <section>
        <h2>{text.employerHeading}</h2>
        <table>
          <tbody>
            <ResultRow label={text.gross} value={money.format(result.gross)} />
            <ResultRow label={`${text.bhxh} (${percent.format(EMPLOYER_RATES.bhxh)})`} value={`${plus}${money.format(result.employer.bhxh)}`} />
            <ResultRow label={`${text.bhyt} (${percent.format(EMPLOYER_RATES.bhyt)})`} value={`${plus}${money.format(result.employer.bhyt)}`} />
            <ResultRow label={`${text.bhtn} (${percent.format(EMPLOYER_RATES.bhtn)})`} value={`${plus}${money.format(result.employer.bhtn)}`} />
            <ResultRow label={text.employerCost} value={money.format(result.employerCost)} total />
          </tbody>
        </table>
      </section>
    </div>
  )
}
