import { useText } from '../i18n.ts'
import { EFFECTIVE_FROM } from './salary.ts'
import { createLongDateFormatter } from '../utils.ts'

/** Shows the date the salary rules in salary.ts take effect. */
export function EffectiveFromNote() {
  const text = useText()
  const effectiveFromDate = new Date(`${EFFECTIVE_FROM}T00:00:00`)
  const longDateFormatter = createLongDateFormatter(text.locale)
  const effectiveFromText = longDateFormatter.format(effectiveFromDate)

  return (
    <p className="hint">
      {text.effectiveFrom} {effectiveFromText}
    </p>
  )
}
