import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { Apple, CalendarDays, ChevronLeft, ChevronRight, Coffee, Moon, Pencil, Plus, Trash2, Undo2, UtensilsCrossed } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { Catalog } from './catalog'
import { dailyPlanDate, dailyPlanMeals, parseDailyPlanDate, shiftDailyPlanDate, type DailyPlanItem, type DailyPlanMeal } from './daily-plan-model'
import { FoodPicker } from './FoodPicker'
import { foodName, useI18n, type Locale } from './i18n'
import type { Recipe } from './model'
import { Button, Card, Empty, ease } from './ui'
import './daily-plan.css'

const strings = {
  vi: {
    title: 'Khẩu phần ăn hằng ngày bạn chọn', description: 'Lên danh sách món cho từng bữa. Bạn có thể để trống khối lượng.',
    today: 'Hôm nay', previousDay: 'Ngày trước', nextDay: 'Ngày sau', pickDay: 'Xem kế hoạch theo ngày',
    add: 'Thêm món', edit: 'Chỉnh sửa', remove: 'Xóa', addTitle: 'Thêm món vào kế hoạch', editTitle: 'Chỉnh món đã lên kế hoạch',
    food: 'Thực phẩm hoặc công thức', personalRecipe: 'Công thức của bạn', savedFood: 'Món đã lưu trong kế hoạch',
    meal: 'Bữa ăn', grams: 'Số gam (không bắt buộc)', date: 'Ngày dùng', save: 'Lưu thay đổi', saveNew: 'Lưu vào kế hoạch', cancel: 'Hủy',
    empty: 'Chưa lên món cho ngày này', emptyDetail: 'Thêm món từ kho thực phẩm hoặc công thức của bạn.',
    invalidFood: 'Chọn một thực phẩm hoặc công thức từ danh sách.', invalidDate: 'Nhập một ngày hợp lệ.',
    invalidGrams: 'Nhập số gam lớn hơn 0 hoặc để trống.', missingItem: 'Món này đã bị xóa khỏi kế hoạch.',
    added: 'Đã thêm món vào kế hoạch.', edited: 'Đã cập nhật món trong kế hoạch.', removed: 'Đã xóa món khỏi kế hoạch.',
    restored: 'Đã khôi phục món.', undo: 'Hoàn tác xóa', breakfast: 'Bữa sáng', lunch: 'Bữa trưa', dinner: 'Bữa tối', snack: 'Bữa phụ',
  },
  en: {
    title: 'Meal plan', description: 'List the foods you want for each meal. Amounts are optional.',
    today: 'Today', previousDay: 'Previous day', nextDay: 'Next day', pickDay: 'Meal plan date',
    add: 'Add food', edit: 'Edit', remove: 'Remove', addTitle: 'Add food to the plan', editTitle: 'Edit planned food',
    food: 'Food or recipe', personalRecipe: 'Your recipe', savedFood: 'Food saved in this plan',
    meal: 'Meal', grams: 'Amount in grams (optional)', date: 'Date', save: 'Save changes', saveNew: 'Save to plan', cancel: 'Cancel',
    empty: 'No foods planned for this day', emptyDetail: 'Add food from the database or choose one of your recipes.',
    invalidFood: 'Choose a food or recipe from the list.', invalidDate: 'Enter a valid date.',
    invalidGrams: 'Enter an amount greater than 0 g or leave it blank.', missingItem: 'This food has been removed from the plan.',
    added: 'Food added to the plan.', edited: 'Planned food updated.', removed: 'Food removed from the plan.',
    restored: 'Food restored.', undo: 'Undo removal', breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snack',
  },
  ja: {
    title: '食事プラン', description: '食事ごとに食べたいものをまとめましょう。量は任意です。',
    today: '今日', previousDay: '前の日', nextDay: '次の日', pickDay: '食事プランの日付',
    add: '食品を追加', edit: '編集', remove: '削除', addTitle: 'プランに食品を追加', editTitle: 'プランの食品を編集',
    food: '食品またはレシピ', personalRecipe: '自分のレシピ', savedFood: 'プランに保存した食品',
    meal: '食事', grams: '量（グラム、任意）', date: '日付', save: '変更を保存', saveNew: 'プランに保存', cancel: 'キャンセル',
    empty: 'この日の食事プランは空です', emptyDetail: 'データベースから食品を選ぶか、自分のレシピを追加できます。',
    invalidFood: 'リストから食品またはレシピを選んでください。', invalidDate: '有効な日付を入力してください。',
    invalidGrams: '0 g より大きい量を入力するか、空欄にしてください。', missingItem: 'この食品はプランから削除されています。',
    added: '食品をプランに追加しました。', edited: 'プランの食品を更新しました。', removed: '食品をプランから削除しました。',
    restored: '食品を元に戻しました。', undo: '削除を取り消す', breakfast: '朝食', lunch: '昼食', dinner: '夕食', snack: '間食',
  },
  ko: {
    title: '식사 계획', description: '끼니마다 먹고 싶은 음식을 정리해 보세요. 양은 비워 두어도 됩니다.',
    today: '오늘', previousDay: '이전 날', nextDay: '다음 날', pickDay: '식사 계획 날짜',
    add: '음식 추가', edit: '수정', remove: '삭제', addTitle: '계획에 음식 추가', editTitle: '계획한 음식 수정',
    food: '식품 또는 레시피', personalRecipe: '내 레시피', savedFood: '계획에 저장된 음식',
    meal: '끼니', grams: '양 (그램, 선택 사항)', date: '날짜', save: '변경사항 저장', saveNew: '계획에 저장', cancel: '취소',
    empty: '이날 계획한 음식이 없습니다', emptyDetail: '식품 목록에서 음식을 찾거나 내 레시피를 고르세요.',
    invalidFood: '목록에서 식품이나 레시피를 고르세요.', invalidDate: '올바른 날짜를 입력하세요.',
    invalidGrams: '0 g보다 큰 값을 입력하거나 비워 두세요.', missingItem: '이 음식은 계획에서 삭제되었습니다.',
    added: '계획에 음식을 추가했습니다.', edited: '계획한 음식을 수정했습니다.', removed: '계획에서 음식을 삭제했습니다.',
    restored: '음식을 복원했습니다.', undo: '삭제 취소', breakfast: '아침', lunch: '점심', dinner: '저녁', snack: '간식',
  },
} satisfies Record<Locale, Record<string, string>>

const mealIcons = { breakfast: Coffee, lunch: UtensilsCrossed, dinner: Moon, snack: Apple }
type PlanCopyKey = keyof typeof strings.en
type Draft = Omit<DailyPlanItem, 'label' | 'grams' | 'id'> & { id?: string; grams: string }
type ValidationKey = Extract<PlanCopyKey, 'invalidFood' | 'invalidDate' | 'invalidGrams' | 'missingItem'>
type DailyPlanProps = {
  catalog: Catalog
  recipes: readonly Recipe[]
  items: readonly DailyPlanItem[]
  onChange: (next: DailyPlanItem[]) => void
  date: string
  onDateChange: (date: string) => void
}

export function DailyPlan({ catalog, recipes, items, onChange, date, onDateChange: setDate }: DailyPlanProps) {
  const { locale, formatDate } = useI18n()
  const copy = strings[locale]
  const reduced = useReducedMotion()
  const id = useId()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [error, setError] = useState<ValidationKey | null>(null)
  const [lastAction, setLastAction] = useState<Extract<PlanCopyKey, 'added' | 'edited' | 'removed' | 'restored'> | null>(null)
  const [undo, setUndo] = useState<{ item: DailyPlanItem; index: number } | null>(null)
  const addButton = useRef<HTMLButtonElement>(null)
  const editorHeading = useRef<HTMLHeadingElement>(null)
  const restoreFocus = useRef<HTMLElement | null>(null)
  const pendingFocus = useRef<'editor' | 'add' | null>(null)

  const recipeOptions = useMemo(() => recipes.map(recipe => ({
    id: 'recipe:' + recipe.id, label: recipe.name, note: copy.personalRecipe,
  })), [recipes, copy.personalRecipe])
  const recipeLabels = useMemo(() => new Map(recipeOptions.map(option => [option.id, option.label])), [recipeOptions])
  const formatAmount = useMemo(() => new Intl.NumberFormat(locale, { maximumSignificantDigits: 8 }), [locale])
  const selectedDate = parseDailyPlanDate(date) ?? new Date()
  const visibleItems = items.filter(item => item.date === date)

  function findLabel(foodId: string) {
    const food = catalog.byId.get(foodId)
    return food ? foodName(food, locale) : recipeLabels.get(foodId)
  }

  const original = draft?.id ? items.find(item => item.id === draft.id) : undefined
  const extraOptions = original && !findLabel(original.foodId)
    ? [...recipeOptions, { id: original.foodId, label: original.label, note: copy.savedFood }]
    : recipeOptions

  useEffect(() => {
    if (draft && pendingFocus.current === 'editor') {
      pendingFocus.current = null
      editorHeading.current?.focus()
    } else if (!draft && pendingFocus.current === 'add') {
      pendingFocus.current = null
      addButton.current?.focus({ preventScroll: true })
    }
  }, [draft])

  function openEditor(item?: DailyPlanItem) {
    const active = document.activeElement
    restoreFocus.current = active instanceof HTMLElement ? active : null
    pendingFocus.current = 'editor'
    setError(null)
    setDraft(item
      ? { id: item.id, foodId: item.foodId, date: item.date, grams: item.grams === null ? '' : String(item.grams), meal: item.meal }
      : { foodId: '', date, grams: '', meal: 'breakfast' })
  }

  function closeEditor() {
    const target = restoreFocus.current
    const stillVisible = !draft?.id || original?.date === date
    if (target?.isConnected && target !== addButton.current && stillVisible) target.focus({ preventScroll: true })
    else pendingFocus.current = 'add'
    setDraft(null)
    setError(null)
  }

  function updateDraft(update: Partial<Draft>) {
    setDraft(previous => previous && { ...previous, ...update })
    setError(null)
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft) return
    if (draft.id && !original) { setError('missingItem'); return }
    const label = findLabel(draft.foodId) ?? (original?.foodId === draft.foodId ? original.label : undefined)
    if (!label) { setError('invalidFood'); return }
    if (!parseDailyPlanDate(draft.date)) { setError('invalidDate'); return }
    const amount = draft.grams.trim()
    const grams = amount ? Number(amount.replace(',', '.')) : null
    if (grams !== null && (!/^(?:\d+([.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(amount) || !Number.isFinite(grams) || grams <= 0)) {
      setError('invalidGrams')
      return
    }
    const item: DailyPlanItem = {
      id: draft.id ?? crypto.randomUUID(), date: draft.date, foodId: draft.foodId, label, grams, meal: draft.meal,
    }
    onChange(draft.id ? items.map(previous => previous.id === item.id ? item : previous) : [...items, item])
    setDate(item.date)
    setLastAction(draft.id ? 'edited' : 'added')
    pendingFocus.current = 'add'
    setDraft(null)
    setError(null)
  }

  function remove(item: DailyPlanItem) {
    setUndo({ item, index: items.findIndex(previous => previous.id === item.id) })
    onChange(items.filter(previous => previous.id !== item.id))
    setLastAction('removed')
    if (draft?.id === item.id) {
      pendingFocus.current = 'add'
      setDraft(null)
      setError(null)
    } else if (draft) editorHeading.current?.focus({ preventScroll: true })
    else addButton.current?.focus({ preventScroll: true })
  }

  function restore() {
    if (!undo) return
    if (!items.some(item => item.id === undo.item.id)) {
      const next = [...items]
      next.splice(undo.index, 0, undo.item)
      onChange(next)
    }
    setDate(undo.item.date)
    setUndo(null)
    setLastAction('restored')
    if (draft) editorHeading.current?.focus({ preventScroll: true })
    else addButton.current?.focus({ preventScroll: true })
  }

  const previousDay = shiftDailyPlanDate(date, -1)
  const nextDay = shiftDailyPlanDate(date, 1)

  return <Card className="daily-plan card-inner" role="region" aria-labelledby={id + '-title'}>
    <div className="daily-plan-heading">
      <span className="panel-icon" aria-hidden><CalendarDays size={18} /></span>
      <div>
        <h2 id={id + '-title'}>{copy.title}</h2>
        <p>{copy.description}</p>
      </div>
      <Button ref={addButton} variant="primary" className="daily-plan-add" onClick={() => openEditor()} disabled={draft !== null}>
        <Plus size={16} className="primary-plus" aria-hidden /> {copy.add}
      </Button>
    </div>
    <div className="daily-plan-daybar">
      <time dateTime={date}>{formatDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</time>
      <div className="daily-plan-dates" role="group" aria-label={copy.pickDay}>
        <Button variant="quiet" onClick={() => setDate(previousDay)} disabled={date === previousDay} aria-label={copy.previousDay} title={copy.previousDay}><ChevronLeft size={17} aria-hidden /></Button>
        <input type="date" aria-label={copy.pickDay} lang={locale} value={date} onChange={event => { if (parseDailyPlanDate(event.target.value)) setDate(event.target.value) }} />
        <Button variant="quiet" onClick={() => setDate(nextDay)} disabled={date === nextDay} aria-label={copy.nextDay} title={copy.nextDay}><ChevronRight size={17} aria-hidden /></Button>
        <Button variant="secondary" onClick={() => setDate(dailyPlanDate())}>{copy.today}</Button>
      </div>
    </div>

    {draft && <form className="daily-plan-editor" onSubmit={save} noValidate aria-labelledby={id + '-editor-title'}>
      <h3 id={id + '-editor-title'} tabIndex={-1} ref={editorHeading}>{draft.id ? copy.editTitle : copy.addTitle}</h3>
      <div className="daily-plan-fields">
        <FoodPicker catalog={catalog} value={draft.foodId} onChange={foodId => updateDraft({ foodId })}
          label={copy.food} extraOptions={extraOptions} required invalid={error === 'invalidFood'}
          ariaDescribedBy={error === 'invalidFood' ? id + '-error' : undefined} />
        <label>{copy.meal}<select value={draft.meal} onChange={event => updateDraft({ meal: event.target.value as DailyPlanMeal })}>
          {dailyPlanMeals.map(meal => <option key={meal} value={meal}>{copy[meal]}</option>)}
        </select></label>
        <label>{copy.grams}<span className="amount-field">
          <input type="text" inputMode="decimal" maxLength={24} value={draft.grams} onChange={event => updateDraft({ grams: event.target.value })}
            aria-invalid={error === 'invalidGrams' || undefined} aria-describedby={error === 'invalidGrams' ? id + '-error' : undefined} />
          <span aria-hidden>g</span>
        </span></label>
        <label>{copy.date}<input type="date" required lang={locale} value={draft.date} onChange={event => updateDraft({ date: event.target.value })}
          aria-invalid={error === 'invalidDate' || undefined} aria-describedby={error === 'invalidDate' ? id + '-error' : undefined} /></label>
      </div>
      {error && <p className="validation" role="alert" id={id + '-error'}>{copy[error]}</p>}
      <div className="daily-plan-editor-actions">
        <Button variant="quiet" onClick={closeEditor}>{copy.cancel}</Button>
        <Button type="submit" variant="primary">{draft.id ? copy.save : copy.saveNew}</Button>
      </div>
    </form>}

    {visibleItems.length ? <div className="daily-plan-list">
      {dailyPlanMeals.map(meal => {
        const mealItems = visibleItems.filter(item => item.meal === meal)
        if (!mealItems.length) return null
        const Icon = mealIcons[meal]
        return <div key={meal} className="daily-plan-meal">
          <h3><Icon size={16} aria-hidden />{copy[meal]}</h3>
          <ul>
            {mealItems.map(item => {
              const label = findLabel(item.foodId) ?? item.label
              return <motion.li key={item.id} initial={reduced ? false : { y: 4, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                transition={{ duration: reduced ? 0 : .18, ease }}>
                <div><strong>{label}</strong>{item.grams !== null && <small>{formatAmount.format(item.grams)} g</small>}</div>
                <div className="daily-plan-actions">
                  <Button variant="quiet" onClick={() => openEditor(item)} aria-label={`${copy.edit} · ${label}`} title={copy.edit}><Pencil size={15} aria-hidden /></Button>
                  <Button variant="quiet" onClick={() => remove(item)} aria-label={`${copy.remove} · ${label}`} title={copy.remove}><Trash2 size={16} aria-hidden /></Button>
                </div>
              </motion.li>
            })}
          </ul>
        </div>
      })}
    </div> : <div className="daily-plan-empty"><Empty title={copy.empty} detail={copy.emptyDetail} /></div>}

    <div className="daily-plan-feedback" data-visible={!!lastAction || undefined}>
      <p role="status">{lastAction ? copy[lastAction] : ''}</p>
      {undo && <Button variant="quiet" onClick={restore}><Undo2 size={15} aria-hidden />{copy.undo}</Button>}
    </div>
  </Card>
}
