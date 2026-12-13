import { useId, useState } from 'react'
import { MoneyField } from '../components/MoneyField.tsx'
import { useText } from '../i18n.ts'
import { EFFECTIVE_FROM, type Region } from './salary.ts'
import { SalaryBreakdown } from './SalaryBreakdown.tsx'

const REGIONS: Region[] = [1, 2, 3, 4]
const MAX_DEPENDENTS = 20

export function SalaryPage() {
  const text = useText()
  const regionId = useId()
  const dependentsId = useId()
  const [gross, setGross] = useState<number | undefined>()
  const [insuranceBase, setInsuranceBase] = useState<number | undefined>()
  const [region, setRegion] = useState<Region>(1)
  const [dependents, setDependents] = useState(0)
  const [allInclusive, setAllInclusive] = useState(false)

  const date = new Intl.DateTimeFormat(text.locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(`${EFFECTIVE_FROM}T00:00:00`),
  )

  return (
    <>
      <h1>{text.salaryTitle}</h1>
      <p className="hint">
        {text.effectiveFrom} {date}
      </p>

      <form className="salary-form" onSubmit={(e) => e.preventDefault()}>
        <MoneyField label={text.grossLabel} value={gross} onChange={setGross} locale={text.locale} />
        <div className="field">
          <label htmlFor={regionId}>{text.regionLabel}</label>
          <select
            id={regionId}
            value={region}
            onChange={(e) => setRegion(Number(e.target.value) as Region)}
          >
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {text.regionNames[r - 1]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={dependentsId}>{text.dependentsLabel}</label>
          <input
            id={dependentsId}
            type="number"
            min={0}
            max={MAX_DEPENDENTS}
            step={1}
            value={dependents}
            onChange={(e) =>
              setDependents(Math.min(MAX_DEPENDENTS, Math.max(0, Math.floor(Number(e.target.value) || 0))))
            }
          />
        </div>
        <MoneyField
          label={text.insuranceBaseLabel}
          hint={text.insuranceBaseHint}
          value={insuranceBase}
          onChange={setInsuranceBase}
          locale={text.locale}
        />
        <div className="field checkbox-field">
          <label>
            <input type="checkbox" checked={allInclusive} onChange={(e) => setAllInclusive(e.target.checked)} />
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
