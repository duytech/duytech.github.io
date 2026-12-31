interface TextListProps {
  items: string[]
}

export function TextList({ items }: TextListProps) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}
