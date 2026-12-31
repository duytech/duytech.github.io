import './ResultRow.css'

interface ResultRowProps {
  label: string
  value: string
  total?: boolean
  muted?: boolean
}

export function ResultRow({ label, value, total, muted }: ResultRowProps) {
  let rowClassName: string | undefined
  if (total) {
    rowClassName = 'total'
  } else if (muted) {
    rowClassName = 'muted'
  }

  return (
    <tr className={rowClassName}>
      <th scope="row">{label}</th>
      <td>{value}</td>
    </tr>
  )
}
