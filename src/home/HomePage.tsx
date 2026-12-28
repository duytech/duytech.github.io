import { Link } from 'react-router'
import { useText } from '../i18n.ts'

export function HomePage() {
  const text = useText()

  return (
    <>
      <h1>{text.homeTitle}</h1>
      <p>{text.homeIntro}</p>
      <h2>{text.toolsHeading}</h2>
      <ul>
        <li>
          <Link to="/salary-calculator">{text.navSalary}</Link>: {text.salaryToolDesc}
        </li>
        <li>
          <Link to="/loan-calculator">{text.navLoan}</Link>: {text.loanToolDesc}
        </li>
        <li>
          <Link to="/cagr-calculator">{text.navCagr}</Link>: {text.cagrToolDesc}
        </li>
        <li>
          <Link to="/day-counter">{text.navDayCounter}</Link>: {text.dayCounterToolDesc}
        </li>
        <li>
          <Link to="/weather">{text.navWeather}</Link>: {text.weatherToolDesc}
        </li>
        <li>
          <Link to="/premier-league">{text.navPremierLeague}</Link>: {text.premierLeagueToolDesc}
        </li>
        <li>
          <Link to="/dario-game">{text.navDarioGame}</Link>: {text.darioGameToolDesc}
        </li>
        <li>
          <Link to="/zombie-game">{text.navZombieGame}</Link>: {text.zombieGameToolDesc}
        </li>
        <li>
          <Link to="/spot-the-bug">{text.navSpotTheBug}</Link>: {text.spotTheBugToolDesc}
        </li>
        <li>
          <Link to="/coding-fundamental">{text.navCodingFundamental}</Link>: {text.codingFundamentalToolDesc}
        </li>
        <li>
          <Link to="/coding-advanced">{text.navCodingAdvanced}</Link>: {text.codingAdvancedToolDesc}
        </li>
      </ul>
    </>
  )
}
