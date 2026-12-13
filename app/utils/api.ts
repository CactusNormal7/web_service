/** Appelle l'API. En cas d'erreur, lève le message lisible du Problem Details. */
export async function callApi<T>(path: string, { token, ...options }: { token?: string; method?: 'GET' | 'POST'; body?: Record<string, unknown> } = {}): Promise<T> {
  const res = await fetch(`/v1${path}`, {
    method: options.method ?? 'GET',
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(options.body && { 'Content-Type': 'application/json' }) },
    body: options.body && JSON.stringify(options.body),
  })
  const body = await res.json()
  if (!res.ok) throw new Error(`${res.status} — ${body.detail}`)
  return body as T
}

export const messageOf = (error: unknown) => error instanceof Error ? error.message : 'Une erreur est survenue.'
