import { useId, useState } from 'react'
import { MoneyField } from '../components/MoneyField.tsx'
import { ResultRow } from '../components/ResultRow.tsx'
import { useText } from '../i18n.ts'
import { calculateLoan, type LoanMethod } from './loan.ts'
import { createMoneyFormatter } from '../utils.ts'

const METHODS: LoanMethod[] = ['reducing', 'annuity']
const MAX_MONTHS = 600

export function LoanPage() {
  const text = useText()
  const rateId = useId()
  const termId = useId()
  const methodId = useId()
  const [principal, setPrincipal] = useState<number | undefined>()
  const [rate, setRate] = useState('')
  const [months, setMonths] = useState('')
  const [method, setMethod] = useState<LoanMethod>('reducing')

  const moneyFormatter = createMoneyFormatter(text.locale)
  const ratePercent = Number(rate)
  const annualRate = ratePercent / 100
  const term = Number(months)
  const valid = principal && rate !== '' && ratePercent >= 0 && Number.isInteger(term) && term >= 1
  const result = valid ? calculateLoan({ principal, annualRate, months: term, method }) : undefined

  // Keeps the term a whole number of months between 1 and MAX_MONTHS; an empty field stays empty.
  function changeMonths(typedMonths: string) {
    if (typedMonths === '') {
      setMonths('')
      return
    }
    const typedNumber = Number(typedMonths) || 1
    const wholeMonths = Math.floor(typedNumber)
    const atLeastOneMonth = Math.max(1, wholeMonths)
    const allowedMonths = Math.min(MAX_MONTHS, atLeastOneMonth)
    setMonths(String(allowedMonths))
  }

  return (
    <>
      <h1>{text.loanTitle}</h1>

      <form className="salary-form" onSubmit={(event) => event.preventDefault()}>
        <MoneyField label={text.loanAmountLabel} value={principal} onChange={setPrincipal} locale={text.locale} />
        <div className="field">
          <label htmlFor={rateId}>{text.rateLabel}</label>
          <input
            id={rateId}
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step={0.01}
            value={rate}
            onChange={(event) => setRate(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor={termId}>{text.termLabel}</label>
          <input
            id={termId}
            type="number"
            min={1}
            max={MAX_MONTHS}
            step={1}
            value={months}
            onChange={(event) => changeMonths(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor={methodId}>{text.methodLabel}</label>
          <select id={methodId} value={method} onChange={(event) => setMethod(event.target.value as LoanMethod)}>
            {METHODS.map((loanMethod) => (
              <option key={loanMethod} value={loanMethod}>
                {text.methodNames[loanMethod]}
              </option>
            ))}
          </select>
        </div>
      </form>

      {result ? (
        <div className="salary-results" aria-live="polite">
          <section>
            <table>
              <tbody>
                <ResultRow label={text.firstPayment} value={moneyFormatter.format(result.firstPayment)} />
                <ResultRow label={text.totalInterest} value={moneyFormatter.format(result.totalInterest)} />
                <ResultRow label={text.totalPayment} value={moneyFormatter.format(result.totalPayment)} total />
              </tbody>
            </table>
          </section>
          <section>
            <h2>{text.scheduleHeading}</h2>
            <div className="table-scroll">
              <table className="schedule">
                <thead>
                  <tr>
                    <th scope="col">{text.colMonth}</th>
                    <th scope="col">{text.colInterest}</th>
                    <th scope="col">{text.colPrincipal}</th>
                    <th scope="col">{text.colPayment}</th>
                    <th scope="col">{text.colBalance}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row) => (
                    <tr key={row.month}>
                      <th scope="row">{row.month}</th>
                      <td>{moneyFormatter.format(row.interest)}</td>
                      <td>{moneyFormatter.format(row.principal)}</td>
                      <td>{moneyFormatter.format(row.payment)}</td>
                      <td>{moneyFormatter.format(row.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <p className="hint">{text.loanDisclaimer}</p>
        </div>
      ) : (
        <p className="hint">{text.enterLoan}</p>
      )}
    </>
  )
}
