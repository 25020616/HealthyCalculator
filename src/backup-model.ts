import { isRecipe, type Recipe } from './model'
import { isJournalEntry, type JournalEntry } from './journal-model'
import { normalizeDailyPlanItems, type DailyPlanItem } from './daily-plan-model'

export type BackupData = { recipes: Recipe[]; journal: JournalEntry[]; plan: DailyPlanItem[] }
const planKey = 'healthy-calculator.daily-plan.v1'
export const maxBackupBytes = 400_000

export function loadPlan() {
  try {
    return normalizeDailyPlanItems(JSON.parse(localStorage.getItem(planKey) ?? '[]'))
  } catch {
    return []
  }
}

export function storePlan(items: readonly DailyPlanItem[]) {
  try {
    localStorage.setItem(planKey, JSON.stringify(items))
    return true
  } catch {
    return false
  }
}

export function mergeById<T extends { id: string }>(local: readonly T[], incoming: readonly T[]) {
  return [...new Map([...local, ...incoming].map(item => [item.id, item])).values()]
}

export function encodeBackup(data: BackupData) {
  const text = JSON.stringify({ version: 1, ...data })
  if (new TextEncoder().encode(text).length > maxBackupBytes) throw new Error('backup-too-large')
  return text
}

export function decodeBackup(text: string): BackupData {
  if (new TextEncoder().encode(text).length > maxBackupBytes) throw new Error('backup-too-large')
  const input: unknown = JSON.parse(text)
  if (!input || typeof input !== 'object') throw new Error('invalid-backup')
  const parsed = input as Partial<BackupData & { version: number }>
  if (parsed.version !== 1 || !Array.isArray(parsed.recipes) || !parsed.recipes.every(isRecipe) ||
    !Array.isArray(parsed.journal) || !parsed.journal.every(isJournalEntry) || !Array.isArray(parsed.plan)) {
    throw new Error('invalid-backup')
  }
  const plan = normalizeDailyPlanItems(parsed.plan)
  if (plan.length !== parsed.plan.length) throw new Error('invalid-backup')
  return { recipes: parsed.recipes, journal: parsed.journal, plan }
}
