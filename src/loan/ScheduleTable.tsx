import { useText } from '../i18n.ts'
import type { LoanRow } from './loan.ts'

interface ScheduleTableProps {
  rows: LoanRow[]
  moneyFormatter: Intl.NumberFormat
}

export function ScheduleTable({ rows, moneyFormatter }: ScheduleTableProps) {
  const text = useText()

  return (
    <section>
      <h2>{text.scheduleHeading}</h2>
      <div className="table-scroll">
        <table className="schedule">
          <thead>
            <tr>
              <th scope="col">{text.colMonth}</th>
              <th scope="col">{text.colInterest}</th>
              <th scope="col">{text.colLoanRepaid}</th>
              <th scope="col">{text.colPayment}</th>
              <th scope="col">{text.colBalance}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.month}>
                <th scope="row">{row.month}</th>
                <td>{moneyFormatter.format(row.interest)}</td>
                <td>{moneyFormatter.format(row.loanRepaid)}</td>
                <td>{moneyFormatter.format(row.payment)}</td>
                <td>{moneyFormatter.format(row.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
