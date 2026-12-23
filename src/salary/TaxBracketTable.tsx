import { useText } from '../i18n.ts'
import type { TaxBracketRow } from './salary.ts'

interface TaxBracketTableProps {
  brackets: TaxBracketRow[]
  moneyFormatter: Intl.NumberFormat
  percentFormatter: Intl.NumberFormat
}

export function TaxBracketTable({ brackets, moneyFormatter, percentFormatter }: TaxBracketTableProps) {
  const text = useText()
  if (brackets.length === 0) {
    return null
  }

  /** e.g. "Đến 10.000.000 ₫", "10.000.000 ₫ – 30.000.000 ₫", "Trên 100.000.000 ₫". */
  function describeBracketRange(bracket: TaxBracketRow) {
    const lowerText = moneyFormatter.format(bracket.lower)
    const upperText = moneyFormatter.format(bracket.upper)
    if (bracket.lower === 0) {
      return `${text.upTo} ${upperText}`
    }
    if (bracket.upper === Infinity) {
      return `${text.above} ${lowerText}`
    }

    return `${lowerText} – ${upperText}`
  }

  return (
    <section>
      <h2>{text.taxBracketsHeading}</h2>
      <div className="table-scroll">
        <table className="schedule">
          <thead>
            <tr>
              <th scope="col">{text.colLevel}</th>
              <th scope="col">{text.colBracketRange}</th>
              <th scope="col">{text.colRate}</th>
              <th scope="col">{text.colTaxedAmount}</th>
              <th scope="col">{text.colBracketTax}</th>
            </tr>
          </thead>
          <tbody>
            {brackets.map((bracket) => (
              <tr key={bracket.level}>
                <th scope="row">{bracket.level}</th>
                <td>{describeBracketRange(bracket)}</td>
                <td>{percentFormatter.format(bracket.rate)}</td>
                <td>{moneyFormatter.format(bracket.taxedAmount)}</td>
                <td>{moneyFormatter.format(bracket.tax)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
