export type BossName = 'cyclops' | 'spider' | 'toad' | 'golem' | 'overlord'

export interface Boss {
  speed: number
  /** Calls this many zombies every so many seconds. */
  summon?: { everySeconds: number; count: number }
  /** Spits slime at the squad every so many seconds. */
  spit?: { everySeconds: number }
  /** No bullet hurts it in the first part of every period. */
  shield?: { everySeconds: number; lastsSeconds: number }
}

export const BOSSES: Record<BossName, Boss> = {
  cyclops: { speed: 4 },
  spider: { speed: 4, summon: { everySeconds: 3.5, count: 6 } },
  toad: { speed: 3.8, spit: { everySeconds: 1.8 } },
  golem: { speed: 3.6, shield: { everySeconds: 5, lastsSeconds: 1.8 } },
  overlord: {
    speed: 3.2,
    summon: { everySeconds: 6, count: 8 },
    spit: { everySeconds: 2.6 },
    shield: { everySeconds: 9, lastsSeconds: 2 },
  },
}

export const BOSS_NAMES = Object.keys(BOSSES) as BossName[]
