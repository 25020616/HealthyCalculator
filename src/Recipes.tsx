import { useRef, useState, type FormEvent } from 'react'
import { ArrowRight, CookingPot, ExternalLink, FlaskConical, Layers3, Pencil, Plus, Save, Scale, Trash2, X } from 'lucide-react'
import type { Catalog } from './catalog'
import { FoodPicker } from './FoodPicker'
import { foodBasis, foodName, useI18n } from './i18n'
import type { Ingredient, Recipe } from './model'
import { fdcFoodUrl, recipePer100g, scaleNutrients, type Nutrients } from './nutrition'
import { Button, Card, Dialog, Empty } from './ui'
import './recipes.css'

type RecipeProps = {
  catalog: Catalog
  recipes: Recipe[]
  onSave: (recipe: Recipe) => void
  onRemove: (id: string) => void
  onUse: (recipe: Recipe) => void
}

type DraftIngredient = { key: string; foodId: string; grams: string }

const freshRow = (ingredient?: Ingredient): DraftIngredient => ({
  key: crypto.randomUUID(),
  foodId: ingredient?.foodId ?? '',
  grams: ingredient ? String(ingredient.grams) : '',
})

const ratioNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 5, useGrouping: false })
const validWeight = (value: number) => Number.isFinite(value) && value > 0
const nutrientLabels = [
  ['kcal', 'Năng lượng', 'kcal'],
  ['protein', 'Đạm', 'g'],
  ['carbs', 'Carbohydrate', 'g'],
  ['fat', 'Chất béo', 'g'],
  ['fiber', 'Chất xơ', 'g'],
] as const

function NutrientGrid({ data }: { data: Nutrients }) {
  const { t, formatNumber } = useI18n()
  return <>
    <dl className="recipe-nutrients">
      {nutrientLabels.map(([key, label, unit]) => <div key={key}>
        <dt>{t(label)}</dt>
        <dd>{data[key] === null ? '—' : <>{formatNumber(data[key])} <small>{unit}</small></>}</dd>
      </div>)}
    </dl>
    {nutrientLabels.some(([key]) => data[key] === null) &&
      <p className="recipe-help recipe-unknown-note">{t('Dấu — cho biết ít nhất một nguyên liệu thiếu số liệu về chất đó.')}</p>}
  </>
}

export function Recipes({ catalog, recipes, onSave, onRemove, onUse }: RecipeProps) {
  const { locale, t, formatNumber } = useI18n()
  const [editId, setEditId] = useState<string>()
  const [name, setName] = useState('')
  const [yieldText, setYieldText] = useState('')
  const [rows, setRows] = useState<DraftIngredient[]>(() => [freshRow()])
  const [ratioInput, setRatioInput] = useState<string>()
  const [portionText, setPortionText] = useState('100')
  const [removal, setRemoval] = useState<Recipe>()
  const [message, setMessage] = useState<{ key: string; name?: string }>()
  const [error, setError] = useState('')
  const nameInput = useRef<HTMLInputElement>(null)

  const yieldGrams = Number(yieldText)
  const ingredients = rows.map(row => ({ foodId: row.foodId, grams: Number(row.grams) }))
  const per100 = recipePer100g(ingredients, yieldGrams, catalog.byId)
  const portion = Number(portionText)
  const portionResult = per100 && validWeight(portion) ? scaleNutrients(per100, portion) : null
  const firstFood = catalog.byId.get(rows[0]?.foodId)
  const ratioEnabled = Boolean(firstFood && validWeight(yieldGrams))
  const firstWeight = ingredients[0]?.grams ?? 0
  const ratioValue = ratioEnabled && validWeight(firstWeight) ? ratioNumber.format(firstWeight / yieldGrams) : ''

  function updateRow(key: string, patch: Partial<Omit<DraftIngredient, 'key'>>) {
    setRatioInput(undefined)
    setError('')
    setRows(previous => previous.map(row => row.key === key ? { ...row, ...patch } : row))
  }
  function updateRatio(value: string) {
    setRatioInput(value)
    setError('')
    const grams = Number(value) * yieldGrams
    setRows(previous => previous.map((row, index) => index === 0 ? {
      ...row, grams: validWeight(grams) ? String(grams) : '',
    } : row))
  }
  function setForm(recipe?: Recipe) {
    setEditId(recipe?.id)
    setName(recipe?.name ?? '')
    setYieldText(recipe ? String(recipe.yieldGrams) : '')
    setRows(recipe?.ingredients.length ? recipe.ingredients.map(freshRow) : [freshRow()])
    setRatioInput(undefined)
    setError('')
    setMessage(undefined)
  }
  function scrollToForm() {
    nameInput.current?.focus()
  }
  function loadExample() {
    setForm({
      id: '', name: t('Ruốc ức gà nhà làm'), yieldGrams: 100,
      ingredients: [{ foodId: 'chicken-breast-roasted', grams: 300 }],
    })
    setEditId(undefined)
    setMessage({ key: 'Đã điền mẫu minh họa. Sửa số cân thực tế của mẻ ruốc trước khi lưu.' })
    scrollToForm()
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (ingredients.some(row => row.foodId && !catalog.byId.has(row.foodId))) {
      setError('Chờ danh mục tải xong hoặc chọn lại nguyên liệu chưa có trong danh mục.')
      return
    }
    if (!name.trim() || !per100) {
      setError('Điền tên, chọn thực phẩm và nhập khối lượng dương cho từng nguyên liệu và thành phẩm.')
      return
    }
    const displayName = name.trim()
    const recipe = { id: editId ?? crypto.randomUUID(), name: displayName, ingredients, yieldGrams }
    onSave(recipe)
    setEditId(recipe.id)
    setName(displayName)
    setError('')
    setMessage({ key: 'Đã lưu {name}.', name: displayName })
  }

  return <div className="recipes">
    <div className="recipe-layout">
      <Card className="recipe-panel">
        <div className="recipe-panel-head">
          <div>
            <p className="eyebrow">{t('Tự định lượng')}</p>
            <h2>{t(editId ? 'Chỉnh công thức' : 'Tạo công thức')}</h2>
          </div>
          <Button className="recipe-example" onClick={loadExample}><FlaskConical size={16} aria-hidden /> {t('Mẫu ruốc gà')}</Button>
        </div>

        <form className="recipe-form" onSubmit={save} noValidate>
          <div className="recipe-form-top">
            <label className="recipe-field">
              <span>{t('Tên công thức')}</span>
              <input type="text" ref={nameInput} value={name} onChange={event => { setName(event.target.value); setError('') }} placeholder={t('Ví dụ: Ruốc ức gà nhà làm')} maxLength={80} required />
            </label>
            <label className="recipe-field">
              <span>{t('Khối lượng thành phẩm')}</span>
              <span className="recipe-input-unit">
                <input type="number" inputMode="decimal" value={yieldText} step="any" min="0" required placeholder="100" onChange={event => {
                  setYieldText(event.target.value)
                  setRatioInput(undefined)
                  setError('')
                }} />
                <span aria-hidden>g</span>
              </span>
            </label>
          </div>

          <fieldset className="recipe-ingredients">
            <legend>{t('Nguyên liệu')}</legend>
            <p className="recipe-help">{t('Chọn đúng trạng thái lúc cân, ví dụ ức gà sống hoặc ức gà đã nấu chín.')}</p>
            <div className="recipe-ingredient-rows">
              {rows.map((row, index) => {
                const food = catalog.byId.get(row.foodId)
                const noteId = 'recipe-food-note-' + row.key
                return <div key={row.key} className="recipe-ingredient">
                  <FoodPicker catalog={catalog} value={row.foodId} label={t('Nguyên liệu {number}', { number: index + 1 })}
                    className="recipe-ingredient-food" required invalid={Boolean(error && !food)}
                    ariaDescribedBy={food || row.foodId ? noteId : undefined}
                    onChange={foodId => updateRow(row.key, { foodId })} />
                  <label className="recipe-field">
                    <span>{t('Khối lượng')}</span>
                    <span className="recipe-input-unit">
                      <input type="number" inputMode="decimal" step="any" min="0" required value={row.grams}
                        aria-label={t('Khối lượng nguyên liệu {number}', { number: index + 1 })}
                        onChange={event => updateRow(row.key, { grams: event.target.value })} placeholder="0" />
                      <span aria-hidden>g</span>
                    </span>
                  </label>
                  <Button variant="icon" className="recipe-remove-row" aria-label={t('Xóa nguyên liệu {number}', { number: index + 1 })} disabled={rows.length === 1}
                    onClick={() => {
                      setRows(previous => previous.filter(it => it.key !== row.key))
                      setRatioInput(undefined)
                    }}><X size={16} aria-hidden /></Button>
                  {food && <div className="recipe-basis" id={noteId}>
                    <span>{foodBasis(food, t, locale)}</span>
                    <a href={fdcFoodUrl(food.fdcId)} target="_blank" rel="noreferrer" aria-label={t('Mở dữ liệu USDA của {name}', { name: foodName(food, locale) })}>USDA <ExternalLink size={12} aria-hidden /></a>
                  </div>}
                  {!food && row.foodId && <p className="recipe-basis" id={noteId}>{t('Nguyên liệu này chưa có trong danh mục đã tải.')}</p>}
                </div>
              })}
            </div>
            <Button className="recipe-add-row" onClick={() => setRows(previous => [...previous, freshRow()])}><Plus size={16} aria-hidden /> {t('Thêm nguyên liệu')}</Button>
          </fieldset>

          <div className="recipe-ratio">
            <span className="recipe-ratio-icon"><Scale size={20} aria-hidden /></span>
            <div>
              <label className="recipe-field">
                <span>{t('Tỷ lệ quy đổi')}</span>
                <span className="recipe-ratio-fields">
                  <input type="number" inputMode="decimal" step="any" min="0" aria-label={t('Số gam nguyên liệu đầu tiên cho 1 gam thành phẩm')}
                    aria-describedby="recipe-ratio-note" value={ratioInput ?? ratioValue} onChange={event => updateRatio(event.target.value)} disabled={!ratioEnabled} placeholder="3" />
                  <span>{t('g nguyên liệu đầu tiên / 1 g thành phẩm')}</span>
                </span>
              </label>
              <p className="recipe-help" id="recipe-ratio-note">{ratioEnabled && firstFood
                ? t('Chỉnh tỷ lệ này để đổi khối lượng của {name}, giữ nguyên các nguyên liệu khác.', { name: foodName(firstFood, locale) })
                : t('Chọn nguyên liệu đầu tiên và nhập khối lượng thành phẩm để chỉnh tỷ lệ.')}</p>
            </div>
          </div>

          {error && <p className="recipe-error" role="alert">{t(error)}</p>}
          <div className="recipe-actions">
            <Button variant="primary" type="submit"><Save size={16} aria-hidden /> {t('Lưu công thức')}</Button>
            {editId && <Button onClick={() => { setForm(); scrollToForm() }}>{t('Tạo công thức khác')}</Button>}
          </div>
          <p className="recipe-feedback" role="status">{message && t(message.key, message.name ? { name: message.name } : undefined)}</p>
        </form>
      </Card>

      <div className="recipe-aside">
        <Card className="recipe-panel recipe-preview">
          <div className="recipe-panel-head">
            <div><p className="eyebrow">{t('Giá trị ước tính')}</p><h2>{t('Tính theo phần ăn')}</h2></div>
            <span className="recipe-ratio-icon"><CookingPot size={19} aria-hidden /></span>
          </div>
          <label className="recipe-field recipe-portion-field">
            <span>{t('Khẩu phần thành phẩm')}</span>
            <span className="recipe-input-unit">
              <input type="number" inputMode="decimal" min="0" step="any" value={portionText} onChange={event => setPortionText(event.target.value)} />
              <span aria-hidden>g</span>
            </span>
          </label>
          {portionResult ? <NutrientGrid data={portionResult} /> : <p className="recipe-preview-empty">{t(per100 ? 'Nhập khối lượng phần ăn lớn hơn 0 g.' : 'Điền nguyên liệu và cân nặng thành phẩm để xem kết quả.')}</p>}
        </Card>

        <Card className="recipe-panel recipe-example-note">
          <Layers3 size={20} aria-hidden />
          <div><h3>{t('Ví dụ ruốc ức gà')}</h3>
            <p>{t('300 g ức gà chín cho 100 g ruốc thì 1 g ruốc tương ứng 3 g ức gà chín. Cân mẻ của bạn để có tỷ lệ phù hợp.')}</p>
            <p>{t('Mẫu này dùng số liệu USDA của ức gà nướng bỏ da. Tính cả dầu hoặc gia vị còn trong thành phẩm. Nhiệt và phần nước bỏ đi có thể làm giá trị thực tế khác ước tính.')}</p>
          </div>
        </Card>
      </div>
    </div>

    <Card className="recipe-panel recipe-library">
      <div className="recipe-panel-head">
        <div><p className="eyebrow">{t('Kho công thức')}</p><h2>{t('Công thức đã lưu')}</h2></div>
        <span className="recipe-count">{formatNumber(recipes.length)}</span>
      </div>
      {recipes.length === 0 ? <Empty title={t('Chưa có công thức')} detail={t('Lưu một công thức để tính khẩu phần cho những lần sau.')} /> :
        <ul>
          {recipes.map(recipe => {
            const preview = recipePer100g(recipe.ingredients, recipe.yieldGrams, catalog.byId)
            return <li key={recipe.id} className="recipe-library-entry">
              <span className="recipe-ratio-icon"><CookingPot size={18} aria-hidden /></span>
              <div className="recipe-library-copy">
                <h3>{recipe.name}</h3>
                <p>{t('{count} nguyên liệu · {weight} g thành phẩm', { count: recipe.ingredients.length, weight: recipe.yieldGrams })}{preview && preview.kcal !== null ? ' · ' + formatNumber(preview.kcal) + ' kcal / 100 g' : ''}</p>
              </div>
              <div className="recipe-library-actions">
                <Button variant="icon" aria-label={t('Chỉnh {name}', { name: recipe.name })} onClick={() => { setForm(recipe); scrollToForm() }}><Pencil size={16} aria-hidden /></Button>
                <Button variant="icon" aria-label={t('Xóa {name}', { name: recipe.name })} onClick={() => setRemoval(recipe)}><Trash2 size={16} aria-hidden /></Button>
                <Button onClick={() => onUse(recipe)} aria-label={t('Tính khẩu phần {name}', { name: recipe.name })}>{t('Tính khẩu phần')} <ArrowRight size={16} aria-hidden /></Button>
              </div>
            </li>
          })}
        </ul>}
    </Card>

    {removal && <Dialog title={t('Xóa công thức?')} onClose={() => setRemoval(undefined)}>
      <div className="recipe-confirm">
        <p>{t('“{name}” sẽ được xóa khỏi kho công thức trên trình duyệt này.', { name: removal.name })}</p>
        <div className="recipe-actions">
          <Button onClick={() => setRemoval(undefined)}>{t('Giữ lại')}</Button>
          <Button variant="primary" onClick={() => {
            onRemove(removal.id)
            if (editId === removal.id) setForm()
            setRemoval(undefined)
            setMessage({ key: 'Đã xóa {name}.', name: removal.name })
          }}><Trash2 size={16} aria-hidden /> {t('Xóa công thức')}</Button>
        </div>
      </div>
    </Dialog>}
  </div>
}
