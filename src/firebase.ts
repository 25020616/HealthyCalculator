import type { FirebaseApp, FirebaseOptions } from 'firebase/app'
import type { Auth } from 'firebase/auth'
import type { Firestore } from 'firebase/firestore/lite'

const appName = 'healthy-calculator'
const requiredKeys = ['apiKey', 'authDomain', 'projectId', 'appId'] as const
const optionalKeys = ['storageBucket', 'messagingSenderId', 'measurementId'] as const

export interface AccountServices {
  app: FirebaseApp
  auth: Auth
  authApi: typeof import('firebase/auth')
}

function validConfig(value: unknown): FirebaseOptions {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid account configuration')
  const record = value as Record<string, unknown>
  const config: FirebaseOptions = {}
  for (const key of [...requiredKeys, ...optionalKeys]) {
    if (!Object.prototype.hasOwnProperty.call(record, key)) continue
    const field = record[key]
    if (typeof field === 'string' && field.trim()) config[key] = field.trim()
  }
  if (!requiredKeys.every(key => config[key])) throw new Error('Incomplete account configuration')
  if (!/^[a-z0-9.-]+$/i.test(config.authDomain!) || !/^[a-z0-9-]+$/i.test(config.projectId!) ||
    !/^\d+:\d+:web:[a-f0-9]+$/i.test(config.appId!)) {
    throw new Error('Invalid Firebase configuration format')
  }
  return config
}

async function initializeServices(): Promise<AccountServices | undefined> {
  const url = new URL(import.meta.env.BASE_URL + 'healthy-account-config.json', document.baseURI)
  if (url.origin !== window.location.origin) return
  const response = await fetch(url, { cache: 'no-cache', credentials: 'same-origin' })
  if (response.status === 404 || response.status === 410) return
  if (!response.ok || (response.url && new URL(response.url).origin !== window.location.origin)) {
    throw new Error('Account configuration could not be loaded')
  }
  if (response.headers.get('content-type')?.includes('text/html')) return
  const config = validConfig(await response.json())
  const [apps, authApi] = await Promise.all([import('firebase/app'), import('firebase/auth')])
  const app = apps.getApps().find(candidate => candidate.name === appName) ?? apps.initializeApp(config, appName)
  return { app, auth: authApi.getAuth(app), authApi }
}

let servicesPromise: Promise<AccountServices | undefined> | undefined

export function loadAccountServices() {
  servicesPromise ??= initializeServices().catch(error => {
    servicesPromise = undefined
    throw error
  })
  return servicesPromise
}

export async function loadAccountDatabase(app: FirebaseApp): Promise<Firestore> {
  const { getFirestore } = await import('firebase/firestore/lite')
  return getFirestore(app)
}
