import { Check, ChevronRight } from 'lucide-react'
import { useI18n } from './i18n'
import type { JournalEntry } from './journal-model'
import type { Nutrients } from './nutrition'
import { Button, Dialog } from './ui'
import './serving-scope.css'

export type ServingSelection = { entryId: string; itemIndex?: number }
type Props = {
  entries: readonly JournalEntry[]
  selected?: ServingSelection
  onSelect: (selection?: ServingSelection) => void
  onClose: () => void
}

export function getSelectedServing(entry: JournalEntry, index: number | undefined, resolveLegacy: (entry: JournalEntry) => Nutrients | null) {
  if (index === undefined) {
    return { label: entry.label, grams: entry.grams, values: entry.nutrients ?? resolveLegacy(entry), estimated: !entry.nutrients }
  }
  const item = entry.items?.[index]
  if (!item) return
  const snapshot = item.nutrients ?? (entry.items?.length === 1 ? entry.nutrients : undefined)
  return {
    label: item.label,
    grams: item.grams,
    values: snapshot ?? resolveLegacy({ id: entry.id, date: entry.date, label: item.label, grams: item.grams }),
    estimated: !snapshot,
  }
}

export function ServingScope({ entries, selected, onSelect, onClose }: Props) {
  const { t, formatNumber } = useI18n()
  const amount = (grams: number) => formatNumber(grams) + ' g'
  const indicator = (active: boolean) => active ? <Check size={17} aria-hidden /> : <ChevronRight size={16} aria-hidden />
  return <Dialog title={t('Chọn khẩu phần để xem')} onClose={onClose}>
    <div className="serving-scope-options">
      <Button className="serving-scope-option" variant="quiet" aria-pressed={!selected} onClick={() => onSelect()}>
        <span>
          <strong>{t('Tổng calo tất cả món')}</strong>
          <small>{t('{count} khẩu phần đã lưu', { count: entries.length })}</small>
        </span>
        {indicator(!selected)}
      </Button>
      {entries.map(entry => {
        const active = selected?.entryId === entry.id && selected.itemIndex === undefined
        return <div className="serving-scope-entry" key={entry.id}>
          <Button className="serving-scope-option" variant="quiet" aria-pressed={active} onClick={() => onSelect({ entryId: entry.id })}>
            <span><strong>{entry.label}</strong><small>{amount(entry.grams)}</small></span>
            {indicator(active)}
          </Button>
          {entry.items && entry.items.length > 1 && <div className="serving-scope-items">
            {entry.items.map((item, index) => {
              const itemActive = selected?.entryId === entry.id && selected.itemIndex === index
              return <Button className="serving-scope-option" key={index} variant="quiet" aria-pressed={itemActive} onClick={() => onSelect({ entryId: entry.id, itemIndex: index })}>
                <span><strong>{item.label}</strong><small>{amount(item.grams)}</small></span>
                {indicator(itemActive)}
              </Button>
            })}
          </div>}
        </div>
      })}
    </div>
  </Dialog>
}
