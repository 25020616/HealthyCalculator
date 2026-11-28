import { useDeferredValue, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, BookOpen, Calculator, Check, ChevronLeft, ChevronRight, CircleHelp, Database, Flame, FlaskConical, Globe2, HardDrive, LayoutDashboard, Leaf, Plus, RefreshCw, Search, Soup, UserRound, Utensils } from 'lucide-react'
import { fdcFoodUrl, foodSources, nutrientKeys, recipePer100g, scaleNutrients, sources, type Food, type FoodSource, type NutrientAmount, type Nutrients } from './nutrition'
import { loadRecipes, normalize, storeRecipes, type Recipe } from './model'
import { Button, Card, Count, Dialog, Empty, RevealRow, Tabs, cascade, ease, rise, spring, still } from './ui'
import { Recipes } from './Recipes'
import { Journal } from './Journal'
import { localDateKey, useJournal } from './journal-model'
import { useCatalog, type Catalog } from './catalog'
import { FoodPicker } from './FoodPicker'
import { DailyPlan } from './DailyPlan'
import { foodBasis, foodName, useI18n, type Locale } from './i18n'
import { searchFoods } from './food-labels'
import { AccountDialog, useAccount } from './account'
import { DataBackup } from './DataBackup'
import { loadPlan, mergeById, storePlan, type BackupData } from './backup-model'
import type { DailyPlanItem } from './daily-plan-model'
import './catalog.css'
import './overview-motion.css'

const views = [
  { id: 'calculator', label: 'Tổng quan', icon: <LayoutDashboard size={15} /> },
  { id: 'foods', label: 'Thực phẩm', icon: <Database size={16} /> },
  { id: 'recipes', label: 'Công thức của tôi', icon: <Soup size={16} /> },
  { id: 'guide', label: 'Nguồn & hướng dẫn', icon: <BookOpen size={16} /> },
  { id: 'data', label: 'Dữ liệu của tôi', icon: <HardDrive size={15} /> },
] as const
type View = (typeof views)[number]['id']
type Portion = { kind: 'food' | 'recipe' | 'floss'; id: string }
const sampleFloss: Recipe = {
  id: 'sample-floss',
  name: 'Ruốc ức gà · mẫu',
  ingredients: [{ foodId: 'chicken-breast-roasted', grams: 300 }],
  yieldGrams: 100,
}
const readRoute = () => views.find(item => '#/' + item.id === location.hash)?.id ?? 'calculator'
const firstPortion: Portion = { kind: 'food', id: 'chicken-breast-roasted' }
const macros = [
  { key: 'protein', label: 'Đạm', color: '#8ae4ba' },
  { key: 'carbs', label: 'Carbohydrate', color: '#a1b8fc' },
  { key: 'fat', label: 'Chất béo', color: '#f2bc84' },
] as const
const whoNutrition = 'https://www.who.int/en/news-room/fact-sheets/detail/healthy-diet'
const whoYouth = 'https://www.who.int/tools/your-life-your-health/life-phase/adolescence-and-youth-10-to-24-years/keeping-well-in-adolescence-and-youth'

export function App() {
  const { t, locale, setLocale } = useI18n()
  const [view, setView] = useState<View>(readRoute)
  const [recipes, setRecipes] = useState(loadRecipes)
  const [plan, setPlan] = useState(loadPlan)
  const [selected, setSelected] = useState(firstPortion)
  const [grams, setGrams] = useState('100')
  const [search, setSearch] = useState(false)
  const [storageFailed, setStorageFailed] = useState(false)
  const [planStorageFailed, setPlanStorageFailed] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const account = useAccount()
  const journal = useJournal()
  const { catalog, status: catalogStatus, retry: retryCatalog } = useCatalog()
  const reduced = useReducedMotion()
  const main = useRef<HTMLElement>(null)
  const save = (next: Recipe[]) => {
    setRecipes(next)
    setStorageFailed(!storeRecipes(next))
  }
  const savePlan = (next: DailyPlanItem[]) => {
    setPlan(next)
    setPlanStorageFailed(!storePlan(next))
  }
  const restoreBackup = (incoming: BackupData) => {
    save(mergeById(recipes, incoming.recipes))
    journal.restoreMany(incoming.journal)
    savePlan(mergeById(plan, incoming.plan))
  }

  useEffect(() => {
    const route = () => { setView(readRoute()); window.scrollTo(0, 0) }
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        event.preventDefault()
        setSearch(true)
      }
    }
    window.addEventListener('hashchange', route)
    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener('hashchange', route)
      window.removeEventListener('keydown', shortcut)
    }
  }, [])

  useEffect(() => {
    document.title = t(views.find(item => item.id === view)?.label ?? 'Tổng quan') + ' · HealthyCalculator'
  }, [view, t])

  function navigate(next: View, event?: MouseEvent<HTMLAnchorElement>) {
    if (event?.metaKey || event?.ctrlKey || event?.shiftKey || event?.altKey || (event && event.button !== 0)) return
    event?.preventDefault()
    if (next === view) return
    location.hash = '/' + next
  }
  function selectPortion(next: Portion) {
    setSelected(next)
    setSearch(false)
    navigate('calculator')
  }
  const useFood = (food: Food) => selectPortion({ kind: 'food', id: food.id })
  const useRecipe = (recipe: Recipe) => selectPortion({ kind: 'recipe', id: recipe.id })
  const boot = (delay: number) => ({
    initial: reduced ? false as const : { opacity: 0, y: 5, filter: 'blur(8px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    transition: { duration: reduced ? 0 : .35, delay: reduced ? 0 : delay, ease },
  })

  return <>
    <a href="#main" className="skip" onClick={event => { event.preventDefault(); main.current?.focus() }}>{t('Đến nội dung chính')}</a>
    <motion.header className="chrome" {...boot(0)}>
      <div className="chrome-top">
        <motion.a className="brand" href="#/calculator" onClick={event => navigate('calculator', event)} {...boot(.04)}>
          <motion.span className="brand-mark" initial={reduced ? false : { scale: .7, rotate: -18 }} animate={{ scale: 1, rotate: 0 }} transition={spring}><Leaf size={21} /></motion.span>
          <span>Healthy<em>Calculator</em><small>{t('Dinh dưỡng theo khẩu phần')}</small></span>
        </motion.a>
        <Button variant="quiet" className="chrome-search" aria-label={t('Tìm thực phẩm hoặc công thức')} onClick={() => setSearch(true)} {...boot(.10)}><Search size={17} /><span>{t('Tìm thực phẩm hoặc công thức')}</span><kbd>Ctrl K</kbd></Button>
        <motion.div className="chrome-preferences" {...boot(.15)}>
          <label className="language-select"><Globe2 size={16} aria-hidden />
            <select aria-label={t('Ngôn ngữ')} value={locale} onChange={event => setLocale(event.target.value as Locale)}>
              <option value="vi" lang="vi">Tiếng Việt</option>
              <option value="en" lang="en">English</option>
              <option value="ja" lang="ja">日本語</option>
              <option value="ko" lang="ko">한국어</option>
            </select>
          </label>
          <Button variant="quiet" className="chrome-account" aria-label={t('Tài khoản')} onClick={() => setAccountOpen(true)}><UserRound size={17} /><span>{t('Tài khoản')}</span></Button>
        </motion.div>
      </div>
      <motion.div className="chrome-bottom" {...boot(.20)}>
        <Tabs view={view} links={views.map(item => ({ ...item, label: t(item.label) }))} onNavigate={(event, id) => navigate(id, event)} />
        <span className="source-tag"><span aria-hidden /> USDA FoodData Central</span>
      </motion.div>
    </motion.header>
    <main className="app-main" tabIndex={-1} ref={main} id="main">
      {(storageFailed || planStorageFailed || journal.storageIssue) && <p className="storage-warning" role="status">{t('Trình duyệt chưa lưu được dữ liệu. Các thay đổi hiện chỉ có hiệu lực trong phiên này.')}</p>}
      {catalogStatus === 'error' && <div className="catalog-alert">
        <p role="status">{t('Chưa tải được kho USDA đầy đủ. Các món có sẵn vẫn dùng được.')}</p>
        <Button variant="quiet" onClick={retryCatalog}><RefreshCw size={14} /> {t('Tải lại kho')}</Button>
      </div>}
      <AnimatePresence mode="wait" onExitComplete={() => main.current?.focus({ preventScroll: true })}>
        <motion.div key={view} className="page-view" variants={cascade} initial={reduced ? false : 'hidden'} animate="visible"
          exit={reduced ? { opacity: 1, transition: { duration: 0 } } : { opacity: 0, scale: .988, y: -8, filter: 'blur(10px)', transition: { duration: .14, ease: 'easeOut' } }}>
          {view === 'calculator' && <CalculatorView selected={selected} grams={grams} setGrams={setGrams} recipes={recipes} onSelect={setSelected} goRecipes={() => navigate('recipes')} journal={journal} catalog={catalog} plan={plan} onPlanChange={savePlan} />}
          {view === 'foods' && <Foods onUse={useFood} catalog={catalog} loading={catalogStatus === 'loading'} />}
          {view === 'recipes' && <>
            <Heading label="Công thức của tôi" title="Cân theo" accent="cách bạn làm." description="Lưu lượng nguyên liệu và khối lượng thành phẩm để dùng lại mỗi lần cân khẩu phần." />
            <Recipes recipes={recipes} catalog={catalog} onSave={recipe => save(recipes.some(item => item.id === recipe.id) ? recipes.map(item => item.id === recipe.id ? recipe : item) : [...recipes, recipe])}
              onRemove={id => { save(recipes.filter(recipe => recipe.id !== id)); if (selected.kind === 'recipe' && selected.id === id) setSelected(firstPortion) }} onUse={useRecipe} />
          </>}
          {view === 'guide' && <Guide />}
          {view === 'data' && <>
            <Heading label="Dữ liệu của tôi" title="Lưu và" accent="khôi phục." description="Tạo bản sao để lấy lại khẩu phần, nhật ký và công thức khi đổi thiết bị." />
            <DataBackup account={account} local={{ recipes, journal: journal.entries, plan }} onRestore={restoreBackup} onAccount={() => setAccountOpen(true)} />
          </>}
        </motion.div>
      </AnimatePresence>
    </main>
    <footer className="app-footer"><span><Leaf size={14} /> HealthyCalculator</span><a href="#/data" onClick={event => navigate('data', event)}>{t('Sao lưu dữ liệu')} <ArrowUpRight size={13} /></a><a href="https://giahuydevtrai.online/">Gia Huy <ArrowUpRight size={13} /></a></footer>
    {search && <QuickSearch recipes={recipes} catalog={catalog} loading={catalogStatus === 'loading'} onClose={() => setSearch(false)} onFood={useFood} onRecipe={useRecipe} onFloss={() => selectPortion({ kind: 'floss', id: sampleFloss.id })} />}
    <AccountDialog account={account} open={accountOpen} onClose={() => setAccountOpen(false)} />
  </>
}

function Heading({ label, title, accent, description, actions }: { label: string; title: string; accent: string; description: string; actions?: React.ReactNode }) {
  const { t } = useI18n()
  const reduced = useReducedMotion()
  return <motion.header className="page-heading" variants={reduced ? still : rise}>
    <div className="hero-copy">
      <p className="eyebrow"><span aria-hidden />{t(label)}</p>
      <h1 className="hero-title"><motion.span variants={reduced ? still : rise}>{t(title)}</motion.span>{' '}<motion.em className="hero-accent" variants={reduced ? still : {
        hidden: { opacity: 0, y: 7, filter: 'blur(8px)' },
        visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: .39, delay: .05, ease } },
      }}>{t(accent)}</motion.em></h1>
      <p className="hero-description">{t(description)}</p>
    </div>
    {actions && <div className="hero-actions">{actions}</div>}
  </motion.header>
}

function CalculatorView({ selected, grams, setGrams, recipes, onSelect, goRecipes, journal, catalog, plan, onPlanChange }: {
  selected: Portion
  grams: string
  setGrams: (value: string) => void
  recipes: Recipe[]
  onSelect: (value: Portion) => void
  goRecipes: () => void
  journal: ReturnType<typeof useJournal>
  catalog: Catalog
  plan: DailyPlanItem[]
  onPlanChange: (next: DailyPlanItem[]) => void
}) {
  const { t, locale, formatNumber } = useI18n()
  const [logOpen, setLogOpen] = useState(false)
  const [saved, setSaved] = useState(0)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (!saved) return
    const timeout = window.setTimeout(() => setSaved(0), 3600)
    return () => window.clearTimeout(timeout)
  }, [saved])
  function jumpTo(id: string) {
    const panel = document.getElementById(id)
    panel?.focus({ preventScroll: true })
    panel?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  }
  const food = selected.kind === 'food' ? catalog.byId.get(selected.id) : undefined
  const recipe = selected.kind === 'floss' ? sampleFloss : selected.kind === 'recipe' ? recipes.find(item => item.id === selected.id) : undefined
  const per100 = food?.nutrients ?? (recipe ? recipePer100g(recipe.ingredients, recipe.yieldGrams, catalog.byId) : null)
  const amount = Number(grams)
  const validAmount = grams.trim() !== '' && amount > 0 && amount <= 100000
  const portion = per100 && validAmount ? scaleNutrients(per100, amount) : null
  const selectedValue = selected.kind === 'food' ? selected.id : selected.kind + ':' + selected.id
  const recipeOptions = useMemo(() => [
    { id: 'floss:' + sampleFloss.id, label: t(sampleFloss.name), note: t('Công thức minh họa') },
    ...recipes.map(item => ({ id: 'recipe:' + item.id, label: item.name, note: t('Công thức của tôi') })),
  ], [recipes, t])
  const selectedName = food ? foodName(food, locale) : selected.kind === 'floss' ? t(sampleFloss.name) : recipe?.name
  const caption = portion && selectedName ? `${formatNumber(amount)} g · ${selectedName}` : t('Chọn khẩu phần để xem chi tiết')

  return <>
    <Heading label="Tổng quan dinh dưỡng" title="Bữa ăn của bạn," accent="tính theo gram." description="Tính dinh dưỡng theo khẩu phần và xem lại những món bạn đã lưu."
      actions={<>
        <Button onClick={() => jumpTo('portion-panel')}><Calculator size={16} /> {t('Tính một món')}</Button>
        <Button variant="primary" onClick={() => jumpTo('daily-portions')}><Plus className="primary-plus" size={17} /> {t('Khẩu phần hôm nay')}</Button>
      </>} />
    <motion.div className="nutrition-stats" variants={cascade} aria-label={t('Thông tin khẩu phần')}>
      <Metric lead label="Năng lượng" value={portion?.kcal} unit="kcal" caption={caption} icon={<Flame size={16} />} onOpen={() => jumpTo('portion-panel')} />
      <Metric label="Đạm" value={portion?.protein} unit="g" caption={caption} color={macros[0].color} onOpen={() => jumpTo('composition-panel')} />
      <Metric label="Carbohydrate" value={portion?.carbs} unit="g" caption={caption} color={macros[1].color} onOpen={() => jumpTo('composition-panel')} />
      <Metric label="Chất béo" value={portion?.fat} unit="g" caption={caption} color={macros[2].color} onOpen={() => jumpTo('composition-panel')} />
    </motion.div>
    <section id="daily-portions" className="daily-plan-anchor" tabIndex={-1} aria-label={t('Khẩu phần ăn hằng ngày bạn chọn')}>
      <DailyPlan catalog={catalog} recipes={recipes} items={plan} onChange={onPlanChange} />
    </section>
    <Journal entries={journal.entries} remove={journal.remove} restore={journal.restore} />
    <RevealRow className="calculator-grid">
      <Card className="card-inner portion-card" id="portion-panel" tabIndex={-1} aria-label={t('Thực phẩm và khối lượng')}>
        <div className="panel-head"><div><p className="eyebrow">{t('Máy tính khẩu phần')}</p><h2>{t('Thực phẩm và khối lượng')}</h2></div><span className="panel-icon"><Utensils size={21} /></span></div>
        <div className="portion-fields">
          <FoodPicker label={t('Thực phẩm hoặc công thức')} catalog={catalog} value={selectedValue} extraOptions={recipeOptions} onChange={value => {
            if (value.startsWith('recipe:')) onSelect({ kind: 'recipe', id: value.slice(7) })
            else if (value.startsWith('floss:')) onSelect({ kind: 'floss', id: sampleFloss.id })
            else onSelect({ kind: 'food', id: value })
          }} />
          <label>{t('Khối lượng phần ăn')}
            <span className="amount-field"><input type="number" inputMode="decimal" min=".01" max="100000" step="any" value={grams} onChange={event => setGrams(event.target.value)} placeholder="100" /><span aria-hidden>g</span></span>
          </label>
        </div>
        <div className="portion-note">
          <span className="note-icon"><CircleHelp size={17} /></span>
          <div>
            <strong>{selectedName ?? t('Chọn một thực phẩm')}</strong>
            <p>{food ? foodBasis(food, t) : t(selected.kind === 'floss' ? 'Mẫu minh họa: 300 g ức gà đã nướng cho 100 g ruốc. Tỷ lệ 3 g/g là ví dụ và có thể khác tùy cách làm.' : recipe ? 'Ước tính từ nguyên liệu bạn khai báo và khối lượng món sau chế biến.' : 'Chọn dữ liệu phù hợp với cách cân và chế biến.')}</p>
            {food && <a className="inline-link" href={fdcFoodUrl(food.fdcId)} target="_blank" rel="noopener noreferrer">{t('Hồ sơ USDA #{id}', { id: String(food.fdcId) })} <ArrowUpRight size={14} /></a>}
            {recipe && <Button variant="quiet" className="note-action" onClick={goRecipes}>{t('Mở công thức')} <ChevronRight size={15} /></Button>}
          </div>
        </div>
        {!validAmount && <p className="validation" role="status">{t('Nhập khối lượng lớn hơn 0 g và không quá 100.000 g.')}</p>}
        {validAmount && !per100 && <p className="catalog-muted" role="status">{t('Chưa có dữ liệu cho toàn bộ nguyên liệu của mục này.')}</p>}
        <Button className="portion-log-button" disabled={!portion || !selectedName} onClick={() => setLogOpen(true)}><Plus size={16} /> {t('Lưu khẩu phần')}</Button>
      </Card>
      <Card className="card-inner chart-card" id="composition-panel" tabIndex={-1} aria-label={t('Thành phần khẩu phần')}>
        <div className="panel-head"><div><p className="eyebrow">{t('Thành phần khẩu phần')}</p><h2>{t('Đạm, carb và chất béo')}</h2></div><span className="panel-icon"><FlaskConical size={21} /></span></div>
        <Composition values={portion} />
        <p className="chart-foot">{t('Tỷ trọng theo gram của ba nhóm chất trong phần ăn. Chất xơ đã nằm trong tổng carbohydrate. Dấu — chỉ giá trị chưa có dữ liệu.')}</p>
      </Card>
    </RevealRow>
    <RevealRow>
      <Card className="card-inner helper-card">
        <span className="panel-icon"><Soup size={22} /></span>
        <div><h2>{t('Ruốc ức gà nhà bạn làm khác?')}</h2><p>{t('Dùng khối lượng nguyên liệu và số gram ruốc sau khi làm, hoặc nhập trực tiếp tỷ lệ gram ức gà trên mỗi gram ruốc.')}</p></div>
        <Button onClick={goRecipes}>{t('Tùy chỉnh công thức')} <ChevronRight size={16} /></Button>
      </Card>
    </RevealRow>
    {logOpen && selectedName && portion && <LogPortion name={selectedName} grams={amount} onClose={() => setLogOpen(false)} onSave={date => {
      if (!journal.add(selectedName, amount, date)) return false
      setLogOpen(false)
      setSaved(Date.now())
      return true
    }} />}
    <div className="journal-toast-slot" role="status">
      <AnimatePresence>
        {Boolean(saved) && <motion.div className="journal-toast" initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}><Check size={17} /> {t('Đã thêm vào nhật ký.')}</motion.div>}
      </AnimatePresence>
    </div>
  </>
}

function LogPortion({ name, grams, onSave, onClose }: { name: string; grams: number; onSave: (date: string) => boolean; onClose: () => void }) {
  const { t, formatNumber } = useI18n()
  const today = localDateKey()
  const [invalid, setInvalid] = useState(false)
  return <Dialog title={t('Lưu khẩu phần')} onClose={onClose}>
    <form className="log-form" onSubmit={event => {
      event.preventDefault()
      const date = new FormData(event.currentTarget).get('date')
      setInvalid(typeof date !== 'string' || !onSave(date))
    }}>
      <div className="portion-note"><span className="note-icon"><Utensils size={17} /></span><div><strong>{name}</strong><p>{formatNumber(grams)} g</p></div></div>
      <label>{t('Ngày ăn')}<input name="date" type="date" required max={today} defaultValue={today} onChange={() => setInvalid(false)} /></label>
      {invalid && <p className="validation" role="alert">{t('Kiểm tra ngày và khối lượng trước khi lưu.')}</p>}
      <Button type="submit" variant="primary"><Plus className="primary-plus" size={16} /> {t('Thêm vào nhật ký')}</Button>
    </form>
  </Dialog>
}

function Metric({ label, value, unit, lead, color, icon, caption, onOpen }: { label: string; value?: NutrientAmount; unit: string; lead?: boolean; color?: string; icon?: React.ReactNode; caption: string; onOpen: () => void }) {
  const { t, formatNumber } = useI18n()
  return <Card className={'metric ' + (lead ? 'metric-lead' : '')}>
    <div className="metric-top">
      <span className="metric-label">{icon ?? <span className="macro-dot" style={{ background: color }} />}{t(label)}</span>
      <Button variant="icon" className="card-expand" onClick={onOpen} aria-label={t('Chi tiết {label}', { label: t(label) })}><ArrowUpRight size={14} /></Button>
    </div>
    <strong>{value == null ? '—' : <Count value={value} format={formatNumber} />} <small>{unit}</small></strong>
    <small className="metric-caption" title={caption}>{caption}</small>
  </Card>
}

function Composition({ values }: { values: Nutrients | null }) {
  const { t, formatNumber } = useI18n()
  const amountText = (value?: NutrientAmount) => value == null ? '—' : formatNumber(value)
  const [active, setActive] = useState<(typeof macros)[number]['key']>()
  const reduced = useReducedMotion()
  const total = values && values.protein !== null && values.carbs !== null && values.fat !== null
    ? values.protein + values.carbs + values.fat : null
  let offset = 0
  const segments = macros.map(macro => {
    const value = values?.[macro.key] ?? null
    const proportion = total && value !== null ? value / total * 100 : 0
    const start = offset
    offset += proportion
    return { ...macro, value, proportion, start }
  })
  const focus = segments.find(segment => segment.key === active)

  return <div className="composition">
    <div className="donut">
      <svg viewBox="0 0 160 160" role="img" aria-label={t('Biểu đồ thành phần của khẩu phần')}>
        <circle cx="80" cy="80" r="63" stroke="var(--track)" strokeWidth="12" fill="none" />
        {segments.filter(segment => segment.proportion > 0).map(segment => <motion.circle key={segment.key} cx="80" cy="80" r="63"
          transform="rotate(-90 80 80)" pathLength="100" stroke={segment.color} strokeWidth="12" fill="none"
          strokeDashoffset={-segment.start} initial={reduced ? false : { strokeDasharray: '0 100' }}
          animate={{ strokeDasharray: Math.max(.12, segment.proportion - (segment.proportion < 100 ? .8 : 0)) + ' 100',
            opacity: !active || active === segment.key ? 1 : .23 }} transition={{ duration: reduced ? 0 : .43, ease }}
          onPointerEnter={() => setActive(segment.key)} onPointerLeave={() => setActive(undefined)} />)}
      </svg>
      <div className="donut-label"><strong>{amountText(focus ? focus.value : total)} <small>g</small></strong><span>{t(focus?.label ?? (total === null ? 'Chưa đủ dữ liệu' : 'Tổng ba nhóm chất'))}</span></div>
    </div>
    <div className="macro-list" aria-label={t('Chi tiết các chất dinh dưỡng')}>
      {segments.map(segment => <motion.button key={segment.key} type="button" className="macro-row" aria-pressed={active === segment.key} onClick={() => setActive(active === segment.key ? undefined : segment.key)}
        whileTap={reduced ? undefined : { scale: .96 }} transition={spring}
        onPointerEnter={event => { if (event.pointerType === 'mouse') setActive(segment.key) }} onPointerLeave={() => setActive(undefined)}
        onFocus={() => setActive(segment.key)} onBlur={() => setActive(undefined)}>
        <span className="macro-dot" style={{ background: segment.color }} /><span>{t(segment.label)}</span><strong>{amountText(segment.value)} g</strong>
      </motion.button>)}
      <div className="fiber-row"><span>{t('Chất xơ')}</span><strong>{amountText(values?.fiber)} g</strong></div>
    </div>
  </div>
}

const foodsPerPage = 24

function Foods({ onUse, catalog, loading }: { onUse: (food: Food) => void; catalog: Catalog; loading: boolean }) {
  const { t, locale, formatNumber } = useI18n()
  const [query, setQuery] = useState('')
  const [source, setSource] = useState<FoodSource | 'all'>('all')
  const [requestedPage, setPage] = useState(0)
  const deferred = useDeferredValue(query)
  const results = useMemo(() => {
    const matches = searchFoods(catalog, deferred, locale)
    return source === 'all' ? matches : matches.filter(food => food.source === source)
  }, [catalog, deferred, source, locale])
  const pages = Math.max(1, Math.ceil(results.length / foodsPerPage))
  const page = Math.min(requestedPage, pages - 1)
  const offset = page * foodsPerPage
  const visible = results.slice(offset, offset + foodsPerPage)
  const heading = useRef<HTMLHeadingElement>(null)
  function turnPage(next: number) {
    setPage(next)
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView({ block: 'nearest' })
  }

  return <>
    <Heading label="Dữ liệu USDA" title="Tra cứu" accent="thực phẩm." description="Chọn đúng loại và tình trạng chế biến. Các số dưới đây tính trên 100 g phần ăn được." />
    <Card className="card-inner foods-card" aria-busy={loading || query !== deferred}>
      <div className="foods-header">
        <div>
          <h2 ref={heading} tabIndex={-1}>{t('{count} kết quả', { count: results.length })}</h2>
          <p className="catalog-muted">{loading ? t('Đang tải toàn bộ kho USDA…') : t('{count} hồ sơ trong kho · Dấu — chỉ trường thiếu dữ liệu.', { count: catalog.foods.length })}</p>
        </div>
        <div className="catalog-filters">
          <label className="search-field"><Search size={17} /><input type="search" aria-label={t('Lọc thực phẩm')} value={query} onChange={event => { setQuery(event.target.value); setPage(0) }} placeholder={t('Ví dụ: phở, đậu phụ, salmon')} /></label>
          <label><span className="sr-only">{t('Bộ dữ liệu')}</span>
            <select value={source} onChange={event => { setSource(event.target.value as FoodSource | 'all'); setPage(0) }}>
              <option value="all">{t('Tất cả nguồn')}</option>
              {Object.entries(foodSources).map(([id, name]) => <option value={id} key={id}>{name}</option>)}
            </select>
          </label>
        </div>
      </div>
      {visible.length ? <div className="table-wrap"><table>
        <thead><tr>{['Thực phẩm', 'kcal', 'Đạm (g)', 'Carb (g)', 'Béo (g)', 'Xơ (g)', 'Nguồn'].map(label => <th key={label} scope="col">{t(label)}</th>)}<th scope="col"><span className="sr-only">{t('Thao tác')}</span></th></tr></thead>
        <tbody>{visible.map(food => <tr key={food.id}>
          <th scope="row"><strong>{foodName(food, locale)}</strong>{food.vi !== food.name && <small>{foodBasis(food, t)}</small>}</th>
          {nutrientKeys.map(key => {
            const value = food.nutrients[key]
            return <td key={key}>{value === null ? '—' : formatNumber(value)}</td>
          })}
          <td><a className="inline-link food-record-link" href={fdcFoodUrl(food.fdcId)} target="_blank" rel="noopener noreferrer" aria-label={t('Hồ sơ USDA #{id}', { id: String(food.fdcId) }) + ' · ' + foodName(food, locale)}>{food.source ? foodSources[food.source] : 'USDA'} <ArrowUpRight size={13} /></a></td>
          <td><Button variant="quiet" onClick={() => onUse(food)} aria-label={t('Tính khẩu phần {name}', { name: foodName(food, locale) })}>{t('Tính')} <ChevronRight size={14} /></Button></td>
        </tr>)}</tbody>
      </table></div> : <Empty title={t(loading ? 'Đang tải danh mục' : 'Chưa tìm thấy thực phẩm')} detail={t(loading ? 'Kho đầy đủ sẽ xuất hiện sau khi tải xong.' : 'Thử tên tiếng Anh hoặc tên nguyên liệu. Với món tự nấu, có thể lưu công thức riêng.')} />}
      {pages > 1 && <nav className="catalog-pages" aria-label={t('Phân trang thực phẩm')}>
        <span>{t('Hiện {start}–{end} / {total}', { start: offset + 1, end: offset + visible.length, total: results.length })}</span>
        <div>
          <Button variant="quiet" disabled={page === 0} onClick={() => turnPage(page - 1)} aria-label={t('Trang trước')}><ChevronLeft size={17} /></Button>
          <span>{t('Trang {page} / {pages}', { page: page + 1, pages })}</span>
          <Button variant="quiet" disabled={page + 1 >= pages} onClick={() => turnPage(page + 1)} aria-label={t('Trang sau')}><ChevronRight size={17} /></Button>
        </div>
      </nav>}
    </Card>
  </>
}

function Guide() {
  const { t } = useI18n()
  return <>
    <Heading label="Cách tính và tài liệu" title="Hiểu số liệu," accent="hiểu bữa ăn." description="Đối chiếu nguồn và chọn dữ liệu phù hợp với món bạn thực sự ăn." />
    <Card className="card-inner guide-content balance-guide">
      <div className="panel-head">
        <div><p className="eyebrow">{t('Thói quen ăn uống')}</p><h2>{t('Gợi ý cho bữa ăn cân bằng')}</h2></div>
        <span className="panel-icon"><Utensils size={20} /></span>
      </div>
      <div className="balance-parts">
        <div><strong>{t('Tinh bột')}</strong><p>{t('Cơm, bún, khoai hoặc ngũ cốc nguyên hạt.')}</p></div>
        <div><strong>{t('Thực phẩm giàu đạm')}</strong><p>{t('Đậu phụ, trứng, đậu, cá hoặc thịt.')}</p></div>
        <div><strong>{t('Rau củ và trái cây')}</strong><p>{t('Chọn nhiều loại theo mùa, chẳng hạn cải thìa, cà rốt hoặc xoài.')}</p></div>
      </div>
      <p>{t('Ví dụ một bữa có cơm, cá hoặc đậu phụ, và rau luộc. Ăn đều các bữa, uống nước khi khát và điều chỉnh lượng ăn theo độ đói, mức vận động và nhu cầu của bạn.')}</p>
      <a className="inline-link" href={whoNutrition} target="_blank" rel="noopener noreferrer">{t('WHO · Ăn uống lành mạnh')} <ArrowUpRight size={15} /></a>
    </Card>
    <div className="guide-grid">
      <Card className="card-inner guide-content">
        <h2>{t('Cách dùng máy tính')}</h2>
        <ol>
          <li>{t('Dùng hồ sơ sống khi cân nguyên liệu sống và hồ sơ đã nấu khi cân phần đã nấu.')}</li>
          <li>{t('Giá trị khẩu phần bằng số liệu trên 100 g nhân với khối lượng phần ăn được rồi chia 100.')}</li>
          <li>{t('Với công thức, cộng dinh dưỡng của nguyên liệu rồi phân bổ theo khối lượng thành phẩm. Ước tính có thể lệch nếu bỏ nước, dầu hoặc một phần nguyên liệu.')}</li>
        </ol>
        <p>{t('Nhu cầu ăn uống thay đổi theo độ tuổi, giai đoạn phát triển và mức vận động. Nếu cần tư vấn riêng, hãy trao đổi với chuyên gia y tế và người lớn bạn tin tưởng.')}</p>
        <a className="inline-link" href={whoYouth} target="_blank" rel="noopener noreferrer">{t('WHO · Sức khỏe tuổi vị thành niên')} <ArrowUpRight size={15} /></a>
      </Card>
      <Card className="card-inner guide-content">
        <h2>{t('Nguồn dữ liệu')}</h2>
        <div className="source-links">{sources.map(source => <a href={source.url} key={source.url} target="_blank" rel="noopener noreferrer">
          <strong>{t(source.name)} <ArrowUpRight size={14} /></strong><small>{t(source.description)}</small>
        </a>)}</div>
      </Card>
    </div>
  </>
}

function QuickSearch({ recipes, catalog, loading, onClose, onFood, onRecipe, onFloss }: {
  recipes: Recipe[]; catalog: Catalog; loading: boolean; onClose: () => void; onFood: (food: Food) => void; onRecipe: (recipe: Recipe) => void; onFloss: () => void
}) {
  const { t, locale } = useI18n()
  const [query, setQuery] = useState('')
  const term = normalize(query.trim())
  const foods = useMemo(() => searchFoods(catalog, query, locale), [catalog, query, locale])
  const sampleName = t(sampleFloss.name)
  const results = [
    ...(normalize(sampleFloss.name + ' ' + sampleName).includes(term) ? [{ id: 'floss', name: sampleName, note: t('Công thức minh họa'), action: onFloss }] : []),
    ...recipes.filter(recipe => normalize(recipe.name).includes(term)).map(recipe => ({ id: 'recipe:' + recipe.id, name: recipe.name, note: t('Công thức của tôi'), action: () => onRecipe(recipe) })),
    ...foods.slice(0, 12).map(food => ({ id: food.id, name: foodName(food, locale), note: foodBasis(food, t), action: () => onFood(food) })),
  ].slice(0, 14)
  return <Dialog title={t('Tìm thực phẩm hoặc công thức')} onClose={onClose}>
    <form onSubmit={event => { event.preventDefault(); results[0]?.action() }}>
      <label className="search-field"><Search size={18} /><input type="search" autoFocus aria-label={t('Tra cứu nhanh')} placeholder={t('Ví dụ: ruốc ức gà, phở, salmon')} value={query} onChange={event => setQuery(event.target.value)} /></label>
      {loading && <p className="catalog-muted" role="status">{t('Đang tải toàn bộ kho USDA…')}</p>}
      <div className="quick-results">{results.length ? results.map(result => <Button key={result.id} variant="quiet" onClick={result.action}>
        <span><strong>{result.name}</strong><small>{result.note}</small></span><ChevronRight size={17} />
      </Button>) : <Empty title={t('Không có kết quả')} />}</div>
    </form>
  </Dialog>
}
