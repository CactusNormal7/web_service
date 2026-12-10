/**
 * Compteur à fenêtre fixe, en mémoire.
 * Une instance = un serveur. Avec 3 serveurs, ce compteur doit vivre dans Redis (voir DECISIONS.md, étape 6).
 */
export class FixedWindowLimiter {
  private counters = new Map<string, { count: number; resetAt: number }>()

  constructor(readonly max: number, readonly windowMs: number) {}

  /** Compte une requête pour `key`. Renvoie si elle passe, et dans combien de secondes réessayer sinon. */
  hit(key: string, now = Date.now()) {
    let counter = this.counters.get(key)
    if (!counter || counter.resetAt <= now) {
      counter = { count: 0, resetAt: now + this.windowMs }
      this.counters.set(key, counter)
      if (this.counters.size > 10_000) this.prune(now)
    }
    counter.count++
    return {
      allowed: counter.count <= this.max,
      remaining: Math.max(0, this.max - counter.count),
      retryAfter: Math.ceil((counter.resetAt - now) / 1000),
    }
  }

  private prune(now: number) {
    for (const [key, c] of this.counters) if (c.resetAt <= now) this.counters.delete(key)
  }
}

const envInt = (name: string, fallback: number) => {
  const v = Number(process.env[name])
  return Number.isInteger(v) && v > 0 ? v : fallback
}

/** Limite globale de l'API : 100 requêtes / 60 s par client (configurable pour les tests). */
export const apiLimiter = new FixedWindowLimiter(envInt('RATE_LIMIT_MAX', 100), envInt('RATE_LIMIT_WINDOW_S', 60) * 1000)

export function tooManyRequests(retryAfter: number, detail: string) {
  return problem(429, 'rate-limited', 'Trop de requêtes', `${detail} Réessayez dans ${retryAfter} s.`)
}
