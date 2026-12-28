/** Vite puts a content hash in these file names, so a new build that changes the code has new names. */
const BUILD_FILE_PATTERN = /\/assets\/index-[\w-]+\.(?:js|css)/g

/** True when the latest index.html loads a build file that the running page did not load. */
export function hasNewVersion(latestHtml: string, runningHtml: string): boolean {
  const latestBuildFiles = latestHtml.match(BUILD_FILE_PATTERN) ?? []

  return latestBuildFiles.some((buildFile) => !runningHtml.includes(buildFile))
}

export async function fetchLatestHtml(): Promise<string> {
  // no-cache asks the server again instead of trusting the copy the browser kept.
  const response = await fetch('/', { cache: 'no-cache' })
  if (!response.ok) {
    throw new Error(`The home page answered ${response.status}`)
  }

  return response.text()
}
