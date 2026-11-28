import { useEffect, useRef, useState } from 'react'
import { nutrientKeys, type Nutrients } from './nutrition'

export type JournalMealItem = { label: string; grams: number; nutrients?: Nutrients }
export type JournalMeal = { items: readonly JournalMealItem[]; nutrients: Nutrients; date: string }
export type JournalEntry = JournalMealItem & {
  id: string
  date: string
  items?: JournalMealItem[]
  nutrients?: Nutrients
}

const key = 'healthy-calculator.journal.v1'
const maxLabelLength = 512
const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/

export function localDateKey(date = new Date()) {
  const pad = (n: number, digits = 2) => String(n).padStart(digits, '0')
  return pad(date.getFullYear(), 4) + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate())
}

function parseDate(value: string) {
  const match = datePattern.exec(value)
  if (!match) return
  const [, year, month, day] = match
  const date = new Date(2000, 0, 1, 12)
  date.setFullYear(Number(year), Number(month) - 1, Number(day))
  if (Number(year) > 0 && localDateKey(date) === value) return date
}

function isMealItem(value: unknown): value is JournalMealItem {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Partial<JournalMealItem>
  return typeof item.label === 'string' && Boolean(item.label.trim()) && item.label.length <= maxLabelLength &&
    typeof item.grams === 'number' && Number.isFinite(item.grams) && item.grams > 0 &&
    (item.nutrients === undefined || isNutrientSnapshot(item.nutrients))
}

function areMealItems(value: unknown): value is JournalMealItem[] {
  if (!Array.isArray(value) || value.length === 0) return false
  for (const item of value) if (!isMealItem(item)) return false
  return true
}

function isNutrientSnapshot(value: unknown): value is Nutrients {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const nutrients = value as Partial<Nutrients>
  return nutrientKeys.every(key => {
    const amount = nutrients[key]
    return amount === null || (typeof amount === 'number' && Number.isFinite(amount) && amount >= 0)
  })
}

export function isJournalEntry(value: unknown): value is JournalEntry {
  if (!isMealItem(value)) return false
  const entry = value as JournalMealItem & Partial<JournalEntry>
  if (typeof entry.id !== 'string' || !entry.id || typeof entry.date !== 'string' || !parseDate(entry.date)) return false
  if (entry.items === undefined && entry.nutrients === undefined) return true
  if (!areMealItems(entry.items) || !isNutrientSnapshot(entry.nutrients)) return false
  const grams = entry.items.reduce((sum, item) => sum + item.grams, 0)
  return Number.isFinite(grams) && Math.abs(grams - entry.grams) <= entry.grams * Number.EPSILON * 2
}

export function normalizeJournalEntries(input: unknown): JournalEntry[] {
  return Array.isArray(input) ? input.filter(isJournalEntry) : []
}

function loadEntries(): JournalEntry[] | null {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(stored) ? normalizeJournalEntries(stored) : null
  } catch {
    return null
  }
}

export type CalorieSeriesPoint = {
  key: string
  date: Date
  kcal: number
  count: number
  missing: boolean
}

export function buildJournalSeries(entries: readonly JournalEntry[], days: 7 | 30 | 90, end = localDateKey()) {
  const latest = parseDate(end) ?? new Date()
  const counts = new Map<string, number>()
  for (const entry of entries) counts.set(entry.date, (counts.get(entry.date) ?? 0) + 1)
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(latest.getTime())
    date.setDate(date.getDate() - (days - 1 - index))
    const key = localDateKey(date)
    return { key, date, count: counts.get(key) ?? 0 }
  })
}

export function buildCalorieSeries(
  entries: readonly JournalEntry[],
  days: 7 | 30 | 90,
  resolveLegacy?: (entry: JournalEntry) => Nutrients | null,
  end = localDateKey(),
): CalorieSeriesPoint[] {
  const latest = parseDate(end) ?? new Date()
  const totals = new Map<string, { kcal: number; count: number; missing: boolean }>()
  for (const entry of entries) {
    const day = totals.get(entry.date) ?? { kcal: 0, count: 0, missing: false }
    day.count += 1
    const snapshot = entry.nutrients ?? resolveLegacy?.(entry)
    const kcal = snapshot?.kcal
    if (typeof kcal === 'number' && Number.isFinite(kcal) && kcal >= 0) day.kcal += kcal
    else day.missing = true
    totals.set(entry.date, day)
  }
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(latest.getTime())
    date.setDate(date.getDate() - (days - 1 - index))
    const dateKey = localDateKey(date)
    const day = totals.get(dateKey)
    return {
      key: dateKey,
      date,
      kcal: day?.kcal ?? 0,
      count: day?.count ?? 0,
      missing: day?.missing ?? false,
    }
  })
}

export function useJournal() {
  const [entries, setEntries] = useState(() => loadEntries() ?? [])
  const [storageIssue, setStorageIssue] = useState(false)
  const latest = useRef(entries)
  const unsaved = useRef(false)
  useEffect(() => {
    function synchronize(event: StorageEvent) {
      if ((event.key !== key && event.key !== null) || unsaved.current) return
      const next = loadEntries()
      if (next) {
        latest.current = next
        setEntries(next)
      }
    }
    window.addEventListener('storage', synchronize)
    return () => window.removeEventListener('storage', synchronize)
  }, [])

  function update(transform: (entries: JournalEntry[]) => JournalEntry[]) {
    const previous = unsaved.current ? latest.current : loadEntries() ?? latest.current
    const next = transform(previous)
    latest.current = next
    setEntries(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      unsaved.current = false
    } catch {
      unsaved.current = true
    }
    setStorageIssue(unsaved.current)
  }

  function add(label: string, grams: number, date: string) {
    const normalized = label.trim()
    if (normalized.length === 0 || normalized.length > maxLabelLength || grams <= 0 || !Number.isFinite(grams) ||
      !parseDate(date) || date > localDateKey()) return false
    const entry = { id: crypto.randomUUID(), label: normalized, grams, date }
    update(previous => [entry, ...previous])
    return true
  }

  function addMeal({ items, nutrients, date }: JournalMeal): JournalEntry | null {
    if (!areMealItems(items) || !isNutrientSnapshot(nutrients) || !parseDate(date) || date > localDateKey()) return null
    const snapshot = items.map(({ label, grams, nutrients }) => ({
      label: label.trim(), grams, ...(nutrients ? { nutrients: { ...nutrients } } : {}),
    }))
    const grams = snapshot.reduce((sum, item) => sum + item.grams, 0)
    if (!Number.isFinite(grams)) return null
    const summary = snapshot.map(item => item.label).join(' + ')
    const { kcal, protein, carbs, fat, fiber } = nutrients
    const entry: JournalEntry = {
      id: crypto.randomUUID(),
      label: summary.length <= maxLabelLength ? summary : snapshot[0].label,
      grams,
      date,
      items: snapshot,
      nutrients: { kcal, protein, carbs, fat, fiber },
    }
    update(previous => [entry, ...previous])
    return entry
  }

  function remove(id: string) {
    update(previous => previous.filter(entry => entry.id !== id))
  }

  function restore(entry: JournalEntry) {
    if (!isJournalEntry(entry)) return
    update(previous => previous.some(item => item.id === entry.id) ? previous : [entry, ...previous])
  }

  function restoreMany(incoming: readonly JournalEntry[]) {
    update(previous => [...new Map([...previous, ...normalizeJournalEntries(incoming)].map(entry => [entry.id, entry])).values()])
  }

  return { entries, add, addMeal, remove, restore, restoreMany, storageIssue }
}
