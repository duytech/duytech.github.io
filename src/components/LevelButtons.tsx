import type { Level } from '../darioGame.ts'
import { useText } from '../i18n.ts'

const LEVEL_CHOICES: Level[] = [1, 2]

interface LevelButtonsProps {
  level: Level
  levelTwoUnlocked: boolean
  disabled: boolean
  onChoose: (level: Level) => void
}

export function LevelButtons({ level, levelTwoUnlocked, disabled, onChoose }: LevelButtonsProps) {
  const text = useText()
  return LEVEL_CHOICES.map((choice) => (
    <button
      key={choice}
      type="button"
      aria-pressed={choice === level}
      onClick={() => onChoose(choice)}
      disabled={disabled || (choice === 2 && !levelTwoUnlocked)}
    >
      {text.darioGame.levelButton} {choice}
    </button>
  ))
}
