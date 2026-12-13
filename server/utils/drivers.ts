import type { DatabaseSync } from 'node:sqlite'
import type { AuthUser } from './jwt'
import { FixedWindowLimiter } from './rateLimit'

const envInt = (name: string, fallback: number) => {
  const v = Number(process.env[name])
  return Number.isInteger(v) && v > 0 ? v : fallback
}

/**
 * Limite par livreur : 3 positions / 5 s (une position toutes les 5 s + marge pour un réseau qui hoquette).
 * Clé = l'identifiant du livreur, donc un livreur qui s'emballe ne bloque que lui.
 */
export const driverLimiter = new FixedWindowLimiter(envInt('DRIVER_RATE_MAX', 3), envInt('DRIVER_RATE_WINDOW_S', 5) * 1000)

export interface DriverPosition {
  driverId: number
  lat: number
  lng: number
  updatedAt: string
}

/**
 * Dernière position connue de chaque livreur, en mémoire (pas en base) :
 * on n'a besoin que de la dernière, elle est périmée en quelques secondes, et 20 000 écritures/min ne doivent pas charger SQLite.
 * Avec plusieurs serveurs : Redis (clé `driver:{id}:position`, TTL 30 s).
 */
export const positions = new Map<number, DriverPosition>()

/** Qui peut suivre un livreur : l'admin, le livreur lui-même, et le client dont il livre une commande en ce moment. */
export function canSeeDriver(db: DatabaseSync, user: AuthUser, driverId: number): boolean {
  if (user.role === 'admin') return true
  if (user.role === 'livreur') return user.id === driverId
  return !!db.prepare('SELECT 1 FROM orders WHERE user_id = ? AND driver_id = ? AND delivered_at IS NULL LIMIT 1').get(user.id, driverId)
}
