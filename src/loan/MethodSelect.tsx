import { useId } from 'react'
import { useText } from '../i18n.ts'
import type { LoanMethod } from './loan.ts'

const METHODS: LoanMethod[] = ['equalLoanRepaid', 'equalPayment']

interface MethodSelectProps {
  value: LoanMethod
  onChange: (method: LoanMethod) => void
}

export function MethodSelect({ value, onChange }: MethodSelectProps) {
  const text = useText()
  const id = useId()

  return (
    <div className="field">
      <label htmlFor={id}>{text.methodLabel}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value as LoanMethod)}>
        {METHODS.map((loanMethod) => (
          <option key={loanMethod} value={loanMethod}>
            {text.methodNames[loanMethod]}
          </option>
        ))}
      </select>
    </div>
  )
}
