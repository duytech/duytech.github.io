import { useState } from 'react'
import { MoneyField } from '../components/MoneyField.tsx'
import { useText } from '../i18n.ts'
import type { LoanMethod } from './loan.ts'
import { LoanBreakdown } from './LoanBreakdown.tsx'
import { MethodSelect } from './MethodSelect.tsx'
import { InterestRateField } from './InterestRateField.tsx'
import { TermField } from './TermField.tsx'

export function LoanPage() {
  const text = useText()
  const [loanAmount, setLoanAmount] = useState<number | undefined>()
  const [interestRateText, setInterestRateText] = useState('')
  const [months, setMonths] = useState('')
  const [method, setMethod] = useState<LoanMethod>('equalLoanRepaid')

  return (
    <>
      <h1>{text.loanTitle}</h1>

      <form className="salary-form" onSubmit={(event) => event.preventDefault()}>
        <MoneyField label={text.loanAmountLabel} value={loanAmount} onChange={setLoanAmount} locale={text.locale} />
        <InterestRateField value={interestRateText} onChange={setInterestRateText} />
        <TermField value={months} onChange={setMonths} />
        <MethodSelect value={method} onChange={setMethod} />
      </form>

      <LoanBreakdown loanAmount={loanAmount} interestRateText={interestRateText} months={months} method={method} />
    </>
  )
}
