import { Routes, Route } from 'react-router'
import { CagrPage } from './cagr/CagrPage.tsx'
import { CodingAdvancedPage } from './codingAdvanced/CodingAdvancedPage.tsx'
import { MultithreadingPage } from './codingAdvanced/multithreading/MultithreadingPage.tsx'
import { RuntimePage } from './codingAdvanced/runtime/RuntimePage.tsx'
import { ConcurrencyBasicsPage } from './codingAdvanced/concurrencyBasics/ConcurrencyBasicsPage.tsx'
import { ProcessThreadPage } from './codingAdvanced/processThread/ProcessThreadPage.tsx'
import { SessionCookieJwtPage } from './codingAdvanced/sessionCookieJwt/SessionCookieJwtPage.tsx'
import { SqlServerPage } from './codingAdvanced/sqlServer/SqlServerPage.tsx'
import { TaskPage } from './codingAdvanced/task/TaskPage.tsx'
import { BoxingPage } from './codingFundamental/boxing/BoxingPage.tsx'
import { CodingFundamentalPage } from './codingFundamental/CodingFundamentalPage.tsx'
import { DayCounterPage } from './dayCounter/DayCounterPage.tsx'
import { DarioGamePage } from './darioGame/DarioGamePage.tsx'
import { Header } from './components/Header.tsx'
import { HomePage } from './home/HomePage.tsx'
import { LoanPage } from './loan/LoanPage.tsx'
import { NewVersionNotice } from './newVersion/NewVersionNotice.tsx'
import { NotFoundPage } from './notFound/NotFoundPage.tsx'
import { PremierLeaguePage } from './premierLeague/PremierLeaguePage.tsx'
import { SalaryPage } from './salary/SalaryPage.tsx'
import { QuestionPage } from './spotTheBug/QuestionPage.tsx'
import { SpotTheBugPage } from './spotTheBug/SpotTheBugPage.tsx'
import { WeatherPage } from './weather/WeatherPage.tsx'
import { ZombieGamePage } from './zombieGame/ZombieGamePage.tsx'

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
          <Route path="/weather" element={<WeatherPage />} />
          <Route path="/premier-league" element={<PremierLeaguePage />} />
          <Route path="/dario-game" element={<DarioGamePage />} />
          <Route path="/zombie-game" element={<ZombieGamePage />} />
          <Route path="/spot-the-bug" element={<SpotTheBugPage />} />
          <Route path="/spot-the-bug/:questionId" element={<QuestionPage />} />
          <Route path="/coding-fundamental" element={<CodingFundamentalPage />} />
          <Route path="/coding-fundamental/boxing-unboxing" element={<BoxingPage />} />
          <Route path="/coding-advanced" element={<CodingAdvancedPage />} />
          <Route path="/coding-advanced/process-thread" element={<ProcessThreadPage />} />
          <Route path="/coding-advanced/task" element={<TaskPage />} />
          <Route path="/coding-advanced/concurrency-parallelism-async" element={<ConcurrencyBasicsPage />} />
          <Route path="/coding-advanced/multithreading" element={<MultithreadingPage />} />
          <Route path="/coding-advanced/os-and-dotnet-runtime" element={<RuntimePage />} />
          <Route path="/coding-advanced/sql-server" element={<SqlServerPage />} />
          <Route path="/coding-advanced/session-cookie-jwt" element={<SessionCookieJwtPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <NewVersionNotice />
    </>
  )
}

export default App
