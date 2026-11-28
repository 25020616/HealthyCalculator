import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, Check, MoreHorizontal, Pencil, Plus, Trash2, Undo2, Utensils } from 'lucide-react'
import type { Catalog } from './catalog'
import { parseDailyPlanDate } from './daily-plan-model'
import { FoodPicker } from './FoodPicker'
import { foodBasis, foodName, useI18n, type Locale, type Translate } from './i18n'
import { localDateKey } from './journal-model'
import type { Recipe } from './model'
import { fdcFoodUrl, recipePer100g, scaleNutrients, sumNutrients, type NutrientAmount } from './nutrition'
import { Button, Card, ease, NumberStepper, SegmentedPill } from './ui'
import './meal-editor.css'

export const sampleFloss: Recipe = {
  id: 'sample-floss',
  name: 'Ruốc ức gà · mẫu',
  ingredients: [{ foodId: 'chicken-breast-roasted', grams: 300 }],
  yieldGrams: 100,
}
const quickGramPresets = [50, 100, 150, 200] as const
const sampleKey = 'floss:' + sampleFloss.id
export type MealDraftItem = { id: string; foodId: string; grams: number }
type ItemDraft = { id?: string; foodId: string; grams: string }
type ResolvedItem = ReturnType<typeof resolveMealItem>

export function resolveMealItem(item: MealDraftItem, catalog: Catalog, recipes: readonly Recipe[], locale: Locale, t: Translate) {
  const food = catalog.byId.get(item.foodId)
  const sample = item.foodId === sampleKey
  const recipe = sample ? sampleFloss : item.foodId.startsWith('recipe:') ? recipes.find(record => record.id === item.foodId.slice(7)) : undefined
  const label = food ? foodName(food, locale) : sample ? t(sampleFloss.name) : recipe?.name ?? t('Chọn một thực phẩm')
  const details = food ? foodBasis(food, t, locale) : t(sample
    ? 'Mẫu minh họa: 300 g ức gà đã nướng cho 100 g ruốc. Tỷ lệ 3 g/g là ví dụ và có thể khác tùy cách làm.'
    : recipe ? 'Ước tính từ nguyên liệu bạn khai báo và khối lượng món sau chế biến.' : 'Chưa có dữ liệu cho toàn bộ nguyên liệu của mục này.')
  const per100 = food?.nutrients ?? (recipe ? recipePer100g(recipe.ingredients, recipe.yieldGrams, catalog.byId) : null)
  return { ...item, label, details, fdcId: food?.fdcId, nutrients: per100 && scaleNutrients(per100, item.grams) }
}

type Props = {
  items: readonly ResolvedItem[]
  catalog: Catalog
  recipes: readonly Recipe[]
  date: string
  energy?: NutrientAmount
  onDateChange: (date: string) => void
  onChange: (items: MealDraftItem[]) => void
  onSave: (date: string) => boolean
  savedNotice: boolean
}

export function MealEditor({ items, catalog, recipes, date, energy, onDateChange, onChange, onSave, savedNotice }: Props) {
  const { t, locale, formatNumber } = useI18n()
  const reduced = useReducedMotion()
  const [draft, setDraft] = useState<ItemDraft>()
  const [openMenu, setOpenMenu] = useState<string>()
  const [validation, setValidation] = useState('')
  const [dateError, setDateError] = useState(false)
  const [removed, setRemoved] = useState<{ item: MealDraftItem; index: number }>()
  const addButton = useRef<HTMLButtonElement>(null)
  const editorStart = useRef<HTMLHeadingElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const menuTrigger = useRef<HTMLButtonElement | null>(null)
  const formId = useId()
  const today = localDateKey()
  const editingId = draft?.id
  const editorOpen = draft !== undefined
  const recipesInPicker = [
    { id: sampleKey, label: t(sampleFloss.name), note: t('Công thức minh họa') },
    ...recipes.map(recipe => ({ id: 'recipe:' + recipe.id, label: recipe.name, note: t('Công thức của tôi') })),
  ]

  useEffect(() => {
    if (editorOpen) editorStart.current?.focus()
  }, [editingId, editorOpen])

  useEffect(() => {
    if (!openMenu) return
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !menu.current?.contains(event.target) && !menuTrigger.current?.contains(event.target)) setOpenMenu(undefined)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [openMenu])

  function openEditor(item?: ResolvedItem) {
    setOpenMenu(undefined)
    setValidation('')
    setDraft(item ? { id: item.id, foodId: item.foodId, grams: String(item.grams) } : { foodId: '', grams: '100' })
  }

  function closeEditor() {
    setDraft(undefined)
    setValidation('')
    requestAnimationFrame(() => {
      if (menuTrigger.current?.isConnected && draft?.id) menuTrigger.current.focus()
      else addButton.current?.focus()
    })
  }

  function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft) return
    const grams = Number(draft.grams)
    if (!draft.foodId) {
      setValidation('Chọn một thực phẩm')
      return
    }
    if (!Number.isFinite(grams) || grams <= 0 || grams > 100000) {
      setValidation('Nhập khối lượng lớn hơn 0 g và không quá 100.000 g.')
      return
    }
    const next = { id: draft.id ?? crypto.randomUUID(), foodId: draft.foodId, grams }
    onChange(draft.id ? items.map(item => item.id === draft.id ? next : item) : [...items, next])
    closeEditor()
  }

  function removeItem(item: ResolvedItem) {
    setOpenMenu(undefined)
    const { id, foodId, grams } = item
    setRemoved({ item: { id, foodId, grams }, index: items.findIndex(value => value.id === id) })
    onChange(items.filter(value => value.id !== item.id))
    addButton.current?.focus()
  }

  function undoRemoval() {
    if (!removed) return
    const next: MealDraftItem[] = [...items]
    next.splice(removed.index, 0, removed.item)
    onChange(next)
    setRemoved(undefined)
    addButton.current?.focus()
  }

  function saveMeal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('date')
    const saved = typeof value === 'string' && onSave(value)
    setDateError(!saved)
    if (saved) setRemoved(undefined)
  }

  function renderEditor() {
    if (!draft) return null
    const draftGrams = Number(draft.grams)
    const preview = draft.foodId && Number.isFinite(draftGrams) && draftGrams > 0 && draftGrams <= 100000
      ? resolveMealItem({ id: 'preview', foodId: draft.foodId, grams: draftGrams }, catalog, recipes, locale, t).nutrients
      : undefined
    const amountText = (value: NutrientAmount | undefined) => value == null ? '—' : formatNumber(value)
    const activePreset = quickGramPresets.find(preset => draft.grams.trim() === String(preset))
    return <form onSubmit={saveItem} className="meal-item-editor" aria-labelledby={formId + '-title'} noValidate>
      <h3 id={formId + '-title'} ref={editorStart} tabIndex={-1}>{t(draft.id ? 'Sửa món ăn' : 'Thêm món')}</h3>
      <div className="portion-fields">
        <FoodPicker catalog={catalog} label={t('Thực phẩm hoặc công thức')} value={draft.foodId} extraOptions={recipesInPicker}
          onChange={foodId => { setDraft({ ...draft, foodId }); setValidation('') }} required />
        <div className="meal-grams-field">
          <label htmlFor={formId + '-grams'}>{t('Khối lượng phần ăn')}</label>
          <NumberStepper
            id={formId + '-grams'}
            value={draft.grams}
            onChange={grams => { setDraft({ ...draft, grams }); setValidation('') }}
            min={1}
            max={100000}
            step={10}
            decimals={1}
            unit="g"
            required
            placeholder="100"
            decreaseLabel={t('Giảm khối lượng')}
            increaseLabel={t('Tăng khối lượng')}
          />
        </div>
      </div>
      <div className="meal-preset-row">
        <SegmentedPill
          ariaLabel={t('Chọn nhanh khối lượng')}
          value={activePreset ? String(activePreset) : undefined}
          onChange={next => { setDraft({ ...draft, grams: next }); setValidation('') }}
          options={quickGramPresets.map(preset => ({ id: String(preset), label: `${preset} g` }))}
          className="meal-preset-segmented"
        />
        <AnimatePresence mode="wait">
          {preview && (
            <motion.span key={draft.foodId + ':' + draft.grams} className="meal-item-preview" aria-live="polite"
              initial={reduced ? false : { opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0, y: -3 }}
              transition={reduced ? { duration: 0 } : { duration: .16, ease }}>
              <strong>{amountText(preview.kcal)} kcal</strong>
              {' · '}{t('Đạm')} {amountText(preview.protein)} g
              {' · '}{t('Carbohydrate')} {amountText(preview.carbs)} g
              {' · '}{t('Chất béo')} {amountText(preview.fat)} g
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      {validation && <p className="validation" role="alert">{t(validation)}</p>}
      <div className="meal-edit-actions">
        <Button variant="quiet" onClick={closeEditor}>{t('Hủy')}</Button>
        <Button variant="primary" type="submit"><Check size={16} /> {t(draft.id ? 'Lưu thay đổi' : 'Thêm vào khẩu phần')}</Button>
      </div>
    </form>
  }

  return <Card className="card-inner portion-card meal-editor" id="portion-panel" tabIndex={-1} aria-label={t('Thực phẩm và khối lượng')}>
    <div className="panel-head meal-head">
      <div><p className="eyebrow">{t('Máy tính khẩu phần')}</p><h2>{t('Thực phẩm và khối lượng')}</h2></div>
      <Button ref={addButton} id="new-serving-food" variant="primary" className="meal-add" disabled={!!draft} onClick={() => openEditor()}>
        <Plus className="primary-plus" size={17} aria-hidden /> {t('Thêm món')}
      </Button>
    </div>
    {draft && !draft.id && renderEditor()}
    {items.length > 0 ? <ul className="meal-items">
      {items.map(item => <li className="meal-item" key={item.id} data-menu-open={openMenu === item.id || undefined}>
        <div className="meal-item-main">
          <span className="note-icon meal-item-icon"><Utensils size={16} aria-hidden /></span>
          <div className="meal-item-copy">
            <strong>{item.label}</strong>
            <small>{item.details}</small>
            {item.fdcId && <a className="inline-link" href={fdcFoodUrl(item.fdcId)} target="_blank" rel="noopener noreferrer">{t('Hồ sơ USDA #{id}', { id: String(item.fdcId) })} <ArrowUpRight size={13} /></a>}
          </div>
          <span className="meal-item-grams">{formatNumber(item.grams)} g</span>
        </div>
        <div className="meal-item-actions" onKeyDown={event => {
          if (event.key === 'Escape' && openMenu === item.id) {
            event.stopPropagation()
            setOpenMenu(undefined)
            menuTrigger.current?.focus()
          }
        }}>
          <Button variant="quiet" className="meal-item-more" disabled={!!draft} aria-expanded={openMenu === item.id}
            aria-controls={openMenu === item.id ? formId + '-actions' : undefined}
            aria-label={t('Tùy chọn món {name}', { name: item.label })}
            onClick={event => { menuTrigger.current = event.currentTarget; setOpenMenu(openMenu === item.id ? undefined : item.id) }}>
            <MoreHorizontal size={19} aria-hidden />
          </Button>
          {openMenu === item.id && <div className="meal-actions-menu" role="group" aria-label={t('Tùy chọn món {name}', { name: item.label })} id={formId + '-actions'} ref={menu}>
            <Button variant="quiet" onClick={() => openEditor(item)}><Pencil size={15} />{t('Sửa món ăn')}</Button>
            <Button variant="quiet" className="meal-remove" onClick={() => removeItem(item)}><Trash2 size={15} />{t('Xóa món')}</Button>
          </div>}
        </div>
        {draft?.id === item.id && renderEditor()}
      </li>)}
    </ul> : !draft && <p className="meal-saved-status">{t('Bấm + Thêm món để bắt đầu khẩu phần.')}</p>}
    {removed && <div className="meal-undo">
      <span role="status">{t('Đã xóa món khỏi khẩu phần.')}</span>
      <Button variant="quiet" onClick={undoRemoval}><Undo2 size={15} />{t('Hoàn tác')}</Button>
    </div>}
    {items.length > 0 && (() => {
      const resolvedNutrients = items.flatMap(item => item.nutrients ? [item.nutrients] : [])
      const summary = resolvedNutrients.length === items.length ? sumNutrients(resolvedNutrients) : null
      const amountText = (value: NutrientAmount | undefined) => value == null ? '—' : formatNumber(value)
      return <p className="meal-energy">
        <span>{t('Năng lượng khẩu phần')} <strong>{energy == null ? '—' : formatNumber(energy)} kcal</strong></span>
        {summary && <span className="meal-energy-macros">
          {t('Đạm')} <strong>{amountText(summary.protein)} g</strong>
          {' · '}{t('Carbohydrate')} <strong>{amountText(summary.carbs)} g</strong>
          {' · '}{t('Chất béo')} <strong>{amountText(summary.fat)} g</strong>
        </span>}
      </p>
    })()}
    <form className="meal-save-form" onSubmit={saveMeal}>
      <label>{t('Ngày ăn')}<input name="date" type="date" lang={locale} max={today} required value={date}
        onChange={event => {
          const value = event.target.value
          if (parseDailyPlanDate(value)) onDateChange(value)
          setDateError(false)
        }} aria-invalid={dateError || undefined} /></label>
      <Button type="submit" variant="primary" disabled={!items.length || !!draft || items.some(item => !item.nutrients)}><Check size={16} /> {t('Lưu khẩu phần')}</Button>
    </form>
    {dateError && <p className="validation" role="alert">{t('Kiểm tra ngày và khối lượng trước khi lưu.')}</p>}
    {items.some(item => !item.nutrients) && <p className="catalog-muted" role="status">{t('Chưa có dữ liệu cho toàn bộ nguyên liệu của mục này.')}</p>}
    {savedNotice && <p className="meal-saved-status" role="status">{t('Đã lưu khẩu phần và cập nhật thành phần.')}</p>}
  </Card>
}
