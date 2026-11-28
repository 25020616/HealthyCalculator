import type { Firestore } from 'firebase/firestore/lite'

export type CloudBackup = { revision: number; savedAt: number; current: string; previous: string | null }

async function documentFor(db: Firestore, uid: string) {
  const sdk = await import('firebase/firestore/lite')
  return { sdk, ref: sdk.doc(db, 'users', uid, 'backups', 'meals') }
}

function parseCloudBackup(data: unknown): CloudBackup | null {
  if (!data || typeof data !== 'object') return null
  const backup = data as Partial<CloudBackup>
  if (!Number.isSafeInteger(backup.revision) || !Number.isFinite(backup.savedAt) ||
    typeof backup.current !== 'string' || (backup.previous !== null && typeof backup.previous !== 'string')) {
    throw new Error('invalid-backup')
  }
  return backup as CloudBackup
}

export async function readCloudBackup(db: Firestore, uid: string) {
  const { sdk, ref } = await documentFor(db, uid)
  return parseCloudBackup((await sdk.getDoc(ref)).data())
}

export async function writeCloudBackup(db: Firestore, uid: string, current: string, expectedRevision: number) {
  const { sdk, ref } = await documentFor(db, uid)
  return sdk.runTransaction(db, async transaction => {
    const backup = parseCloudBackup((await transaction.get(ref)).data())
    if ((backup?.revision ?? 0) !== expectedRevision) throw new Error('backup-conflict')
    if (backup?.current === current) return backup
    const next: CloudBackup = {
      revision: expectedRevision + 1, savedAt: Date.now(), current, previous: backup?.current ?? null,
    }
    transaction.set(ref, next)
    return next
  })
}
