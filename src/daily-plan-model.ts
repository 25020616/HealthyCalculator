import { localDateKey } from './journal-model'

export const dailyPlanMeals = ['breakfast', 'lunch', 'dinner', 'snack'] as const

export type DailyPlanMeal = (typeof dailyPlanMeals)[number]

export type DailyPlanItem = {
  id: string
  date: string
  foodId: string
  label: string
  grams: number | null
  meal: DailyPlanMeal
}

export const dailyPlanDate = localDateKey

export function parseDailyPlanDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match || match[1] === '0000') return null
  const [, year, month, day] = match
  const date = new Date(2000, 0, 1, 12)
  date.setFullYear(Number(year), Number(month) - 1, Number(day))
  return dailyPlanDate(date) === value ? date : null
}

export function shiftDailyPlanDate(value: string, days: number): string {
  const date = parseDailyPlanDate(value)
  if (!date) return dailyPlanDate()
  date.setDate(date.getDate() + days)
  const next = dailyPlanDate(date)
  return parseDailyPlanDate(next) ? next : value
}

export function normalizeDailyPlanItems(input: unknown): DailyPlanItem[] {
  if (!Array.isArray(input)) return []
  const items: DailyPlanItem[] = []
  const seen = new Set<string>()
  for (const value of input) {
    if (!value || typeof value !== 'object') continue
    const { id, date, foodId, label, grams, meal } = value as Partial<DailyPlanItem>
    if (typeof id !== 'string' || !id || seen.has(id) ||
      typeof date !== 'string' || !parseDailyPlanDate(date) ||
      typeof foodId !== 'string' || !foodId ||
      typeof label !== 'string' || !label.trim() ||
      (grams !== null && (typeof grams !== 'number' || !Number.isFinite(grams) || grams <= 0)) ||
      !meal || !dailyPlanMeals.includes(meal)) continue
    items.push({ id, date, foodId, label: label.trim(), grams, meal })
    seen.add(id)
  }
  return items
}
