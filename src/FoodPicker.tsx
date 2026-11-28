import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import type { Catalog } from './catalog'
import { searchFoods } from './food-labels'
import { foodBasis, foodName, useI18n } from './i18n'
import { normalize } from './model'
import './food-picker.css'

type FoodOption = { id: string; label: string; note: string }

type FoodPickerProps = {
  catalog: Catalog
  value: string
  onChange: (foodId: string) => void
  label: string
  id?: string
  className?: string
  ariaDescribedBy?: string
  invalid?: boolean
  required?: boolean
  extraOptions?: readonly FoodOption[]
}

const extraNone: readonly FoodOption[] = []
const maxResults = 24

export function FoodPicker({
  catalog, value, onChange, label, id, className = '', ariaDescribedBy, invalid, required, extraOptions = extraNone,
}: FoodPickerProps) {
  const { locale, t } = useI18n()
  const uniqueId = useId()
  const inputId = id ?? uniqueId
  const listId = inputId + '-options'
  const list = useRef<HTMLUListElement>(null)
  const scrollActive = useRef(false)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState<string>()

  const food = catalog.byId.get(value)
  const choice = food ? foodName(food, locale) : extraOptions.find(option => option.id === value)?.label ?? (value ? t('Món đã lưu') : '')
  const options = useMemo(() => {
    if (!open) return []
    const terms = normalize(query).trim().split(/\s+/).filter(Boolean)
    const extraLimit = terms.length ? 12 : 5
    const extras = extraOptions.filter(option => terms.every(term => normalize(option.label + ' ' + option.note).includes(term)))
      .slice(0, extraLimit)
    const results = searchFoods(catalog, query, locale).slice(0, maxResults - extras.length)
    return [...extras, ...results.map(item => ({ id: item.id, label: foodName(item, locale), note: foodBasis(item, t, locale) }))]
  }, [catalog, extraOptions, open, query, locale, t])
  const activeIndex = options.findIndex(option => option.id === active)

  useEffect(() => {
    if (!open || activeIndex < 0 || !scrollActive.current) return
    scrollActive.current = false
    const option = list.current?.children.item(activeIndex)
    if (option instanceof HTMLElement) option.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, open])

  function dismiss() {
    scrollActive.current = false
    setQuery('')
    setActive(undefined)
    setOpen(false)
  }

  function select(option: FoodOption) {
    onChange(option.id)
    dismiss()
  }

  function handleKeys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      event.stopPropagation()
      dismiss()
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
        return
      }
      if (!options.length) return
      const last = options.length - 1
      const next = event.key === 'ArrowDown' ? Math.min(activeIndex + 1, last) : activeIndex <= 0 ? last : activeIndex - 1
      scrollActive.current = true
      setActive(options[next].id)
    } else if (event.key === 'Enter' && open) {
      event.preventDefault()
      if (options.length) select(options[activeIndex >= 0 ? activeIndex : 0])
    }
  }

  return <div className={'food-picker ' + className} data-open={open || undefined}>
    <label className="food-picker-label" htmlFor={inputId}>{label}</label>
    <div className="food-picker-control">
      <Search size={15} aria-hidden />
      <input type="text" role="combobox" id={inputId}
        aria-expanded={open} aria-controls={open ? listId : undefined} aria-autocomplete="list"
        aria-activedescendant={open && activeIndex >= 0 ? listId + '-' + activeIndex : undefined}
        aria-describedby={ariaDescribedBy} aria-invalid={invalid || undefined} aria-required={required || undefined}
        inputMode="search" enterKeyHint="search" spellCheck={false} autoComplete="off"
        value={open ? query : choice} placeholder={choice || t('Tìm thực phẩm')}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onBlur={dismiss} onKeyDown={handleKeys}
        onChange={event => { setQuery(event.target.value); setOpen(true); setActive(undefined) }} />
      <ChevronDown size={15} className="food-picker-chevron" aria-hidden />
    </div>
    {open && <div className="food-picker-popup">
      <ul id={listId} role="listbox" aria-label={t('Thực phẩm cho {label}', { label })} ref={list}>
        {options.map((option, index) => <li key={option.id} id={listId + '-' + index} role="option"
          aria-selected={option.id === value} data-active={activeIndex === index || undefined}
          onPointerMove={event => {
            if (event.pointerType !== 'touch') {
              scrollActive.current = false
              setActive(option.id)
            }
          }}
          onMouseDown={event => event.preventDefault()}
          onClick={() => select(option)}>
          <span><strong>{option.label}</strong>{option.note && <small>{option.note}</small>}</span>
          {option.id === value && <Check size={16} aria-hidden />}
        </li>)}
      </ul>
      {options.length === 0 && <p role="status">{t('Chưa thấy thực phẩm trong dữ liệu đã tải. Thử tên tiếng Anh hoặc từ ngắn hơn.')}</p>}
    </div>}
  </div>
}
