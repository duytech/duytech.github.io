/** Sends a GET request and reads the JSON answer. Throws when the server answers with an error status. */
export async function fetchJson<ResponseBody>(
  endpoint: string,
  parameters: Record<string, string>,
  signal?: AbortSignal,
): Promise<ResponseBody> {
  const query = new URLSearchParams(parameters)
  const response = await fetch(`${endpoint}?${query}`, { signal })
  if (!response.ok) {
    throw new Error(`${endpoint} answered ${response.status}`)
  }

  return response.json() as Promise<ResponseBody>
}
