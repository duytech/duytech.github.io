import { useState } from 'react'
import { MoneyField } from '../components/MoneyField.tsx'
import { useText } from '../i18n.ts'
import type { LoanMethod } from './loan.ts'
import { LoanBreakdown } from './LoanBreakdown.tsx'
import { MethodSelect } from './MethodSelect.tsx'
import { RateField } from './RateField.tsx'
import { TermField } from './TermField.tsx'

export function LoanPage() {
  const text = useText()
  const [loanAmount, setLoanAmount] = useState<number | undefined>()
  const [rate, setRate] = useState('')
  const [months, setMonths] = useState('')
  const [method, setMethod] = useState<LoanMethod>('reducing')

  return (
    <>
      <h1>{text.loanTitle}</h1>

      <form className="salary-form" onSubmit={(event) => event.preventDefault()}>
        <MoneyField label={text.loanAmountLabel} value={loanAmount} onChange={setLoanAmount} locale={text.locale} />
        <RateField value={rate} onChange={setRate} />
        <TermField value={months} onChange={setMonths} />
        <MethodSelect value={method} onChange={setMethod} />
      </form>

      <LoanBreakdown loanAmount={loanAmount} rate={rate} months={months} method={method} />
    </>
  )
}
