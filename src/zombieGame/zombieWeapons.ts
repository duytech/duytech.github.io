export type WeaponName = 'rifle' | 'shotgun' | 'machineGun' | 'rocket' | 'laser'

export interface Weapon {
  /** Time between two volleys. */
  volleySeconds: number
  /** Damage of one volley for each soldier, shared by the bullets. */
  power: number
  maxBullets: number
  bulletSpeed: number
  /** Shorter than the bridge, so enemies come near enough to see well before they fall. */
  range: number
  /** Sideways speed of the outermost bullets of a volley. */
  spread: number
  /** The bullet flies on through everything it hits. */
  pierces: boolean
  /** Everything this near in x is hit too; 0 for weapons that do not explode. */
  blastHalfWidth: number
}

const PLAIN_BULLET = { bulletSpeed: 95, range: 60, spread: 0, pierces: false, blastHalfWidth: 0 }

export const WEAPONS: Record<WeaponName, Weapon> = {
  rifle: { ...PLAIN_BULLET, volleySeconds: 0.3, power: 1, maxBullets: 8 },
  shotgun: { ...PLAIN_BULLET, volleySeconds: 0.5, power: 2.6, maxBullets: 11, range: 45, spread: 0.6 },
  machineGun: { ...PLAIN_BULLET, volleySeconds: 0.11, power: 0.5, maxBullets: 4 },
  rocket: { ...PLAIN_BULLET, volleySeconds: 0.9, power: 2.5, maxBullets: 3, bulletSpeed: 65, range: 70, blastHalfWidth: 0.28 },
  laser: { ...PLAIN_BULLET, volleySeconds: 0.45, power: 1.6, maxBullets: 5, bulletSpeed: 160, range: 80, pierces: true },
}

export const WEAPON_NAMES = Object.keys(WEAPONS) as WeaponName[]
