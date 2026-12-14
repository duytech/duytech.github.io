import { useText } from '../i18n.ts'
import { calculateNetSalary, type SalaryInput } from './salary.ts'
import { EmployeeTable } from './EmployeeTable.tsx'
import { EmployerTable } from './EmployerTable.tsx'
import { TaxBracketTable } from './TaxBracketTable.tsx'
import { createMoneyFormatter, createPercentFormatter } from '../utils.ts'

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
  const moneyFormatter = createMoneyFormatter(text.locale)
  const percentFormatter = createPercentFormatter(text.locale, 1)

  return (
    <div className="salary-results" aria-live="polite">
      <EmployeeTable result={result} allInclusive={allInclusive} moneyFormatter={moneyFormatter} percentFormatter={percentFormatter} />
      <TaxBracketTable brackets={result.taxBrackets} moneyFormatter={moneyFormatter} percentFormatter={percentFormatter} />
      <EmployerTable result={result} allInclusive={allInclusive} moneyFormatter={moneyFormatter} percentFormatter={percentFormatter} />
    </div>
  )
}
