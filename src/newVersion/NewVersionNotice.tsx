import { useEffect, useState } from 'react'
import { useText } from '../i18n.ts'
import { fetchLatestHtml, hasNewVersion } from './newVersion.ts'
import './NewVersionNotice.css'

const CHECK_INTERVAL_MILLISECONDS = 5 * 60 * 1000

export function NewVersionNotice() {
  const text = useText().newVersion
  const [isNewVersionAvailable, setIsNewVersionAvailable] = useState(false)
  const [isDismissed, setIsDismissed] = useState(false)

  useEffect(() => {
    if (isNewVersionAvailable) {
      return
    }

    async function checkForNewVersion() {
      if (document.hidden) {
        return
      }
      try {
        const latestHtml = await fetchLatestHtml()
        const runningHtml = document.documentElement.outerHTML
        if (hasNewVersion(latestHtml, runningHtml)) {
          setIsNewVersionAvailable(true)
        }
      } catch {
        // Offline or server error: the next check tries again.
      }
    }

    void checkForNewVersion()
    const checkTimer = setInterval(checkForNewVersion, CHECK_INTERVAL_MILLISECONDS)
    document.addEventListener('visibilitychange', checkForNewVersion)

    return () => {
      clearInterval(checkTimer)
      document.removeEventListener('visibilitychange', checkForNewVersion)
    }
  }, [isNewVersionAvailable])

  const isVisible = isNewVersionAvailable && !isDismissed

  // The status region stays in the page while empty, so screen readers announce the notice when it appears.
  return (
    <div role="status">
      {isVisible && (
        <div className="new-version-notice">
          <p>{text.message}</p>
          <button type="button" onClick={() => window.location.reload()}>
            {text.reload}
          </button>
          <button type="button" onClick={() => setIsDismissed(true)}>
            {text.dismiss}
          </button>
        </div>
      )}
    </div>
  )
}
