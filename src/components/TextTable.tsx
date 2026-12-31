interface TextTableProps {
  headings: string[]
  rows: string[][]
}

export function TextTable({ headings, rows }: TextTableProps) {
  return (
    <div className="table-scroll">
      <table className="comparison-table">
        <thead>
          <tr>
            {headings.map((heading) => (
              <th key={heading} scope="col">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([rowName, ...cells]) => (
            <tr key={rowName}>
              <th scope="row">{rowName}</th>
              {cells.map((cell) => (
                <td key={cell}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
