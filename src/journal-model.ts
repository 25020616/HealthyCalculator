import { useEffect, useRef, useState } from 'react'

export type JournalEntry = { id: string; label: string; grams: number; date: string }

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

export function isJournalEntry(value: unknown): value is JournalEntry {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Partial<JournalEntry>
  return typeof entry.id === 'string' && Boolean(entry.id) &&
    typeof entry.label === 'string' && Boolean(entry.label.trim()) && entry.label.length <= maxLabelLength &&
    typeof entry.grams === 'number' && Number.isFinite(entry.grams) && entry.grams > 0 &&
    typeof entry.date === 'string' && Boolean(parseDate(entry.date))
}

function loadEntries(): JournalEntry[] | null {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(stored) ? stored.filter(isJournalEntry) : null
  } catch {
    return null
  }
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

  function remove(id: string) {
    update(previous => previous.filter(entry => entry.id !== id))
  }

  function restore(entry: JournalEntry) {
    if (!isJournalEntry(entry)) return
    update(previous => previous.some(item => item.id === entry.id) ? previous : [entry, ...previous])
  }

  function restoreMany(incoming: readonly JournalEntry[]) {
    update(previous => [...new Map([...previous, ...incoming].map(entry => [entry.id, entry])).values()])
  }

  return { entries, add, remove, restore, restoreMany, storageIssue }
}
