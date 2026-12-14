import { useState } from 'react'
import { MoneyField } from '../components/MoneyField.tsx'
import { CagrBreakdown } from './CagrBreakdown.tsx'
import { PeriodsField } from './PeriodsField.tsx'
import { useText } from '../i18n.ts'

export function CagrPage() {
  const text = useText()
  const [startValue, setStartValue] = useState<number | undefined>()
  const [endValue, setEndValue] = useState<number | undefined>()
  const [periods, setPeriods] = useState('')

  return (
    <>
      <h1>{text.cagrTitle}</h1>

      <form className="salary-form" onSubmit={(event) => event.preventDefault()}>
        <MoneyField label={text.startValueLabel} value={startValue} onChange={setStartValue} locale={text.locale} />
        <MoneyField label={text.endValueLabel} value={endValue} onChange={setEndValue} locale={text.locale} />
        <PeriodsField value={periods} onChange={setPeriods} />
      </form>

      <CagrBreakdown startValue={startValue} endValue={endValue} periods={periods} />
    </>
  )
}
