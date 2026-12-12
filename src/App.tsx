import { Routes, Route } from 'react-router'
import { CagrPage } from './pages/CagrPage.tsx'
import { DayCounterPage } from './pages/DayCounterPage.tsx'
import { DarioGamePage } from './pages/DarioGamePage.tsx'
import { Header } from './components/Header.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { LoanPage } from './pages/LoanPage.tsx'
import { NotFoundPage } from './pages/NotFoundPage.tsx'
import { SalaryPage } from './pages/SalaryPage.tsx'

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
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  )
}

export default App
