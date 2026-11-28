import { useId, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { parseDailyPlanDate, shiftDailyPlanDate } from './daily-plan-model'
import { useI18n, type Locale } from './i18n'
import { localDateKey } from './journal-model'
import { Button } from './ui'
import './summary-date-picker.css'

const copy = {
  vi: { date: 'Ngày tổng hợp', previous: 'Ngày trước', next: 'Ngày sau', today: 'Hôm nay', invalid: 'Chọn một ngày hợp lệ, không sau hôm nay.' },
  en: { date: 'Summary date', previous: 'Previous day', next: 'Next day', today: 'Today', invalid: 'Choose a valid date up to today.' },
  ja: { date: '集計日', previous: '前の日', next: '次の日', today: '今日', invalid: '今日までの有効な日付を選択してください。' },
  ko: { date: '요약 날짜', previous: '이전 날', next: '다음 날', today: '오늘', invalid: '오늘까지의 유효한 날짜를 선택하세요.' },
} satisfies Record<Locale, { date: string; previous: string; next: string; today: string; invalid: string }>

const dateOptions = { dateStyle: 'full' } as const

export function SummaryDatePicker({ date, onChange }: { date: string; onChange: (date: string) => void }) {
  const { locale, formatDate } = useI18n()
  const labels = copy[locale]
  const id = useId()
  const [edit, setEdit] = useState<{ original: string; value: string }>()
  const now = new Date()
  const today = localDateKey(now)
  const selectedDay = date <= today ? parseDailyPlanDate(date) : null
  const selected = selectedDay ? date : today
  const editedValue = edit?.original === selected ? edit.value : undefined
  const invalid = Boolean(editedValue)
  const previous = shiftDailyPlanDate(selected, -1)
  const next = shiftDailyPlanDate(selected, 1)

  function commit(value: string) {
    setEdit(undefined)
    if (value !== date) onChange(value)
  }

  return <div className="summary-date-picker" role="group" aria-label={labels.date}>
    <div className="summary-date-controls">
      <Button variant="quiet" className="summary-date-step" aria-label={labels.previous} title={labels.previous}
        aria-disabled={previous === selected || undefined} onClick={() => { if (previous !== selected) commit(previous) }}>
        <ChevronLeft size={17} aria-hidden />
      </Button>
      <input aria-label={labels.date} type="date" lang={locale} min="0001-01-01" max={today}
        value={editedValue ?? selected} aria-invalid={invalid || undefined}
        aria-describedby={invalid ? id + '-error' : undefined}
        onChange={event => {
          const value = event.currentTarget.value
          if (value <= today && parseDailyPlanDate(value)) commit(value)
          else setEdit({ original: selected, value })
        }}
        onBlur={() => setEdit(undefined)} />
      <Button variant="quiet" className="summary-date-step" aria-label={labels.next} title={labels.next}
        aria-disabled={next === selected || next > today || undefined}
        onClick={() => { if (next !== selected && next <= today) commit(next) }}>
        <ChevronRight size={17} aria-hidden />
      </Button>
      <Button className="summary-date-today" onClick={() => commit(today)}>{labels.today}</Button>
    </div>
    {invalid && <p className="summary-date-error" id={id + '-error'} role="status">{labels.invalid}</p>}
    <span className="sr-only" role="status">
      {labels.date}{' · '}<time dateTime={selected}>{formatDate(selectedDay ?? now, dateOptions)}</time>
    </span>
  </div>
}
