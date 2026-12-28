import { Link } from 'react-router'
import { useText } from '../i18n.ts'

export function CodingFundamentalPage() {
  const text = useText()

  return (
    <>
      <h1>{text.navCodingFundamental}</h1>
      <p>{text.codingFundamentalIntro}</p>
      <ol>
        <li>
          <Link to="/coding-fundamental/boxing-unboxing">{text.boxingLesson.title}</Link>: {text.boxingLesson.description}
        </li>
      </ol>
    </>
  )
}
