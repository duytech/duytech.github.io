import type { Level } from '../darioGame.ts'
import { useText } from '../i18n.ts'

const LEVEL_CHOICES: Level[] = [1, 2, 3]

interface LevelButtonsProps {
  level: Level
  /** Highest level the visitor may choose. */
  unlockedLevel: Level
  disabled: boolean
  onChoose: (level: Level) => void
}

export function LevelButtons({ level, unlockedLevel, disabled, onChoose }: LevelButtonsProps) {
  const text = useText()
  return LEVEL_CHOICES.map((choice) => (
    <button
      key={choice}
      type="button"
      aria-pressed={choice === level}
      onClick={() => onChoose(choice)}
      disabled={disabled || choice > unlockedLevel}
    >
      {text.darioGame.levelButton} {choice}
    </button>
  ))
}
