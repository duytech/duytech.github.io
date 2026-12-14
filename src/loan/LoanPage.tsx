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
  const [principal, setPrincipal] = useState<number | undefined>()
  const [rate, setRate] = useState('')
  const [months, setMonths] = useState('')
  const [method, setMethod] = useState<LoanMethod>('reducing')

  return (
    <>
      <h1>{text.loanTitle}</h1>

      <form className="salary-form" onSubmit={(event) => event.preventDefault()}>
        <MoneyField label={text.loanAmountLabel} value={principal} onChange={setPrincipal} locale={text.locale} />
        <RateField value={rate} onChange={setRate} />
        <TermField value={months} onChange={setMonths} />
        <MethodSelect value={method} onChange={setMethod} />
      </form>

      <LoanBreakdown principal={principal} rate={rate} months={months} method={method} />
    </>
  )
}
