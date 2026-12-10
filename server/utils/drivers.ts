import { FixedWindowLimiter } from './rateLimit'

const envInt = (name: string, fallback: number) => {
  const v = Number(process.env[name])
  return Number.isInteger(v) && v > 0 ? v : fallback
}

/** 20 livreurs simulés (identifiants 1 à 20). En vrai : table `drivers` chargée en cache. */
export const DRIVER_COUNT = 20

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

export function driverIdParam(event: Parameters<typeof idParam>[0]) {
  const id = idParam(event, 'driverId')
  if (id > DRIVER_COUNT) throw notFound(`Le livreur ${id} n'existe pas.`)
  return id
}
