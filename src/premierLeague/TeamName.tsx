import './TeamName.css'

interface TeamNameProps {
  name: string
  badgeUrl: string | null
}

export function TeamName({ name, badgeUrl }: TeamNameProps) {
  return (
    <>
      {/* TheSportsDB serves a 100 × 100 version of each badge under /tiny. */}
      {badgeUrl && <img className="team-badge" src={`${badgeUrl}/tiny`} alt="" width="24" height="24" />} {name}
    </>
  )
}
