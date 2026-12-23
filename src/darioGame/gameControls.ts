export type Action = 'left' | 'right' | 'jump' | 'fire'

export type HeldActions = Record<Action, boolean>

export const KEY_ACTIONS: Record<string, Action> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  KeyX: 'fire',
  KeyJ: 'fire',
  Space: 'jump',
}

/** The game action of a key, or undefined when the page should handle the key itself. */
export function keyAction(event: { code: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean }): Action | undefined {
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return undefined
  }

  return KEY_ACTIONS[event.code]
}
