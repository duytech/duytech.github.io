import { useText } from '../i18n.ts'
import { calculateNetSalary, type SalaryInput } from './salary.ts'
import { EmployeeTable } from './EmployeeTable.tsx'
import { EmployerTable } from './EmployerTable.tsx'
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

  return (
    <div className="salary-results" aria-live="polite">
      <EmployeeTable result={result} allInclusive={allInclusive} money={money} percent={percent} />
      <TaxBracketTable brackets={result.taxBrackets} money={money} percent={percent} />
      <EmployerTable result={result} allInclusive={allInclusive} money={money} percent={percent} />
    </div>
  )
}
