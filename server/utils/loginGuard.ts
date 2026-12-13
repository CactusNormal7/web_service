/**
 * Compte les essais de connexion, en mémoire, et bloque après `max` échecs.
 * Un essai est compté AVANT de vérifier le mot de passe : 100 requêtes envoyées en même temps ne passent pas toutes.
 * Avec plusieurs serveurs, ce compteur doit vivre dans Redis, comme celui de l'API.
 */
export class LoginGuard {
  readonly max: number
  readonly lockMs: number
  private entries = new Map<string, { count: number; resetAt: number }>()

  constructor(max: number, lockMs: number) {
    this.max = max
    this.lockMs = lockMs
  }

  /** Réserve un essai. Renvoie 0 s'il est permis, sinon le nombre de secondes à attendre. */
  reserve(key: string, now = Date.now()): number {
    let entry = this.entries.get(key)
    if (!entry || entry.resetAt <= now) {
      if (this.entries.size > 10_000) this.prune(now)
      entry = { count: 0, resetAt: now + this.lockMs }
      this.entries.set(key, entry)
    }
    if (entry.count >= this.max) return Math.ceil((entry.resetAt - now) / 1000)
    entry.count++
    // Dernier essai permis : le blocage dure lockMs à partir de maintenant.
    if (entry.count === this.max) entry.resetAt = now + this.lockMs
    return 0
  }

  /** Rend un essai qui n'était pas un échec. */
  release(key: string) {
    const entry = this.entries.get(key)
    if (entry && entry.count > 0) entry.count--
  }

  /** Connexion réussie : on repart de zéro. */
  reset(key: string) {
    this.entries.delete(key)
  }

  failures(key: string): number {
    return this.entries.get(key)?.count ?? 0
  }

  private prune(now: number) {
    for (const [key, e] of this.entries) if (e.resetAt <= now) this.entries.delete(key)
  }
}

const LOCK_MS = 15 * 60 * 1000

/** Par compte : arrête celui qui vise une personne. L'e-mail compte même s'il est inconnu, pour ne pas révéler les comptes. */
export const accountGuard = new LoginGuard(5, LOCK_MS)

/** Par adresse IP : arrête celui qui essaie un mot de passe sur beaucoup de comptes. Plus large, car une école partage une IP. */
export const ipGuard = new LoginGuard(20, LOCK_MS)
