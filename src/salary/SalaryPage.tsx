import { useState } from 'react'
import { MoneyField } from '../components/MoneyField.tsx'
import { useText } from '../i18n.ts'
import { DependentsField } from './DependentsField.tsx'
import { RegionSelect } from './RegionSelect.tsx'
import { EFFECTIVE_FROM, type Region } from './salary.ts'
import { SalaryBreakdown } from './SalaryBreakdown.tsx'
import { createLongDateFormatter } from '../utils.ts'

export function SalaryPage() {
  const text = useText()
  const [gross, setGross] = useState<number | undefined>()
  const [insuranceBase, setInsuranceBase] = useState<number | undefined>()
  const [region, setRegion] = useState<Region>(1)
  const [dependents, setDependents] = useState(0)
  const [allInclusive, setAllInclusive] = useState(false)

  const effectiveFromDate = new Date(`${EFFECTIVE_FROM}T00:00:00`)
  const longDateFormatter = createLongDateFormatter(text.locale)
  const effectiveFromText = longDateFormatter.format(effectiveFromDate)

  return (
    <>
      <h1>{text.salaryTitle}</h1>
      <p className="hint">
        {text.effectiveFrom} {effectiveFromText}
      </p>

      <form className="salary-form" onSubmit={(event) => event.preventDefault()}>
        <MoneyField label={text.grossLabel} value={gross} onChange={setGross} locale={text.locale} />
        <RegionSelect value={region} onChange={setRegion} />
        <DependentsField value={dependents} onChange={setDependents} />
        <MoneyField
          label={text.insuranceBaseLabel}
          hint={text.insuranceBaseHint}
          value={insuranceBase}
          onChange={setInsuranceBase}
          locale={text.locale}
        />
        <div className="field checkbox-field">
          <label>
            <input type="checkbox" checked={allInclusive} onChange={(event) => setAllInclusive(event.target.checked)} />
            {text.allInclusiveLabel}
          </label>
        </div>
      </form>

      <SalaryBreakdown
        gross={gross}
        insuranceBase={insuranceBase}
        region={region}
        dependents={dependents}
        allInclusive={allInclusive}
      />
    </>
  )
}
