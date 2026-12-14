import { Routes, Route } from 'react-router'
import { CagrPage } from './cagr/CagrPage.tsx'
import { DayCounterPage } from './dayCounter/DayCounterPage.tsx'
import { DarioGamePage } from './darioGame/DarioGamePage.tsx'
import { DarioPhaserPage } from './darioPhaser/DarioPhaserPage.tsx'
import { Header } from './components/Header.tsx'
import { HomePage } from './home/HomePage.tsx'
import { LoanPage } from './loan/LoanPage.tsx'
import { NotFoundPage } from './notFound/NotFoundPage.tsx'
import { SalaryPage } from './salary/SalaryPage.tsx'

function App() {
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/salary-calculator" element={<SalaryPage />} />
          <Route path="/loan-calculator" element={<LoanPage />} />
          <Route path="/cagr-calculator" element={<CagrPage />} />
          <Route path="/day-counter" element={<DayCounterPage />} />
          <Route path="/dario-game" element={<DarioGamePage />} />
          <Route path="/dario-phaser" element={<DarioPhaserPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  )
}

export default App
