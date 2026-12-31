import { NavLink } from 'react-router'
import { useText } from '../i18n.ts'
import { LanguageSwitcher } from './LanguageSwitcher.tsx'
import { ThemeSwitcher } from './ThemeSwitcher.tsx'
import './Header.css'

export function Header() {
  const text = useText()

  return (
    <header className="site-header">
      <nav className="site-nav">
        <NavLink to="/" end>
          {text.navHome}
        </NavLink>
        <NavLink to="/salary-calculator">{text.navSalary}</NavLink>
        <NavLink to="/loan-calculator">{text.navLoan}</NavLink>
        <NavLink to="/cagr-calculator">{text.navCagr}</NavLink>
        <NavLink to="/day-counter">{text.navDayCounter}</NavLink>
        <NavLink to="/weather">{text.navWeather}</NavLink>
        <NavLink to="/premier-league">{text.navPremierLeague}</NavLink>
        <NavLink to="/dario-game">{text.navDarioGame}</NavLink>
        <NavLink to="/zombie-game">{text.navZombieGame}</NavLink>
        <NavLink to="/spot-the-bug">{text.navSpotTheBug}</NavLink>
        <NavLink to="/coding-fundamental">{text.navCodingFundamental}</NavLink>
        <NavLink to="/coding-advanced">{text.navCodingAdvanced}</NavLink>
      </nav>
      <div className="header-controls">
        <ThemeSwitcher />
        <LanguageSwitcher />
      </div>
    </header>
  )
}
