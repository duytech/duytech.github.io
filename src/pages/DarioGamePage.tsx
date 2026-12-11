import { DarioGame } from '../components/DarioGame.tsx'
import { useText } from '../i18n.ts'

export function DarioGamePage() {
  const text = useText()
  return (
    <>
      <h1>{text.darioGameTitle}</h1>
      <p>{text.darioGameIntro}</p>
      <DarioGame />
    </>
  )
}
