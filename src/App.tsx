import { useDeferredValue, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, Database, Flame, FlaskConical, Globe2, HardDrive, History, LayoutDashboard, Leaf, MoreHorizontal, Plus, RefreshCw, Search, Soup, UserRound, Utensils } from 'lucide-react'
import { fdcFoodUrl, foodSources, nutrientKeys, sources, sumNutrients, type Food, type FoodSource, type NutrientAmount, type Nutrients } from './nutrition'
import { loadRecipes, normalize, storeRecipes, type Recipe } from './model'
import { Button, Card, Count, Dialog, Empty, GlassSelect, RevealRow, Tabs, cascade, ease, rise, spring, still } from './ui'
import { Recipes } from './Recipes'
import { Journal } from './Journal'
import { localDateKey, useJournal, type JournalEntry } from './journal-model'
import { useCatalog, type Catalog } from './catalog'
import { MealEditor, resolveMealItem, sampleFloss, type MealDraftItem } from './MealEditor'
import { SummaryDatePicker } from './SummaryDatePicker'
import { getSelectedServing, ServingScope, type ServingSelection } from './ServingScope'
import { foodBasis, foodName, useI18n, type Locale } from './i18n'
import { searchFoods } from './food-labels'
import { AccountDialog, useAccount } from './account'
import { DataBackup } from './DataBackup'
import { loadPlan, mergeById, storePlan, type BackupData } from './backup-model'
import { parseDailyPlanDate, type DailyPlanItem } from './daily-plan-model'
import { makeLegacyResolver, summarizeDay } from './daily-composition'
import { EnergyNeeds } from './EnergyNeeds'
import './catalog.css'
import './overview-motion.css'
import './daily-composition.css'

const views = [
  { id: 'calculator', label: 'Tổng quan', icon: <LayoutDashboard size={15} /> },
  { id: 'foods', label: 'Thực phẩm', icon: <Database size={16} /> },
  { id: 'recipes', label: 'Công thức của tôi', icon: <Soup size={16} /> },
  { id: 'guide', label: 'Nguồn & hướng dẫn', icon: <BookOpen size={16} /> },
  { id: 'data', label: 'Dữ liệu của tôi', icon: <HardDrive size={15} /> },
] as const
type View = (typeof views)[number]['id']
const readRoute = () => views.find(item => '#/' + item.id === location.hash)?.id ?? 'calculator'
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
  const [mealItems, setMealItems] = useState<MealDraftItem[]>([])
  const [summaryDate, setSummaryDate] = useState(localDateKey)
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
  function updateMealItems(next: MealDraftItem[]) {
    setMealItems(next)
  }
  function selectPortion(foodId: string) {
    const item = { id: crypto.randomUUID(), foodId, grams: 100 }
    setMealItems(previous => [...previous, item])
    setSearch(false)
    navigate('calculator')
  }
  const useFood = (food: Food) => selectPortion(food.id)
  const useRecipe = (recipe: Recipe) => selectPortion('recipe:' + recipe.id)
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
          <div className="language-select"><Globe2 size={16} aria-hidden />
            <GlassSelect
              ariaLabel={t('Ngôn ngữ')}
              align="end"
              value={locale}
              onChange={(next: Locale) => setLocale(next)}
              options={[
                { value: 'en', label: 'English', lang: 'en' },
                { value: 'vi', label: 'Tiếng Việt', lang: 'vi' },
                { value: 'ja', label: '日本語', lang: 'ja' },
                { value: 'ko', label: '한국어', lang: 'ko' },
              ]}
            />
          </div>
          <Button variant="quiet" className="chrome-account" aria-label={t('Tài khoản')} onClick={() => setAccountOpen(true)}>
            <UserRound size={17} />
            <span>{account.status === 'signed-in' ? (account.email?.split('@')[0] || t('Tài khoản')) : t('Tài khoản')}</span>
            {account.status === 'signed-in' && <span className="account-online-dot" aria-hidden="true" />}
          </Button>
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
          {view === 'calculator' && <CalculatorView items={mealItems} onItemsChange={updateMealItems}
            summaryDate={summaryDate} onDateChange={setSummaryDate} recipes={recipes} goRecipes={() => navigate('recipes')}
            journal={journal} catalog={catalog} />}
          {view === 'foods' && <Foods onUse={useFood} catalog={catalog} loading={catalogStatus === 'loading'} />}
          {view === 'recipes' && <>
            <Heading label="Công thức của tôi" title="Cân theo" accent="cách bạn làm." description="Lưu lượng nguyên liệu và khối lượng thành phẩm để dùng lại mỗi lần cân khẩu phần." />
            <Recipes recipes={recipes} catalog={catalog} onSave={recipe => save(recipes.some(item => item.id === recipe.id) ? recipes.map(item => item.id === recipe.id ? recipe : item) : [...recipes, recipe])}
              onRemove={id => {
                save(recipes.filter(recipe => recipe.id !== id))
                if (mealItems.some(item => item.foodId === 'recipe:' + id)) updateMealItems(mealItems.filter(item => item.foodId !== 'recipe:' + id))
              }} onUse={useRecipe} />
          </>}
          {view === 'guide' && <Guide />}
          {view === 'data' && <>
            <Heading label="Dữ liệu của tôi" title="Lưu và" accent="khôi phục." description="Tạo bản sao để lấy lại khẩu phần, nhật ký và công thức khi đổi thiết bị." />
            <DataBackup account={account} local={{ recipes, journal: journal.entries, plan }} onRestore={restoreBackup} onAccount={() => setAccountOpen(true)} />
          </>}
        </motion.div>
      </AnimatePresence>
    </main>
    <footer className="app-footer"><span><Leaf size={14} /> HealthyCalculator</span><a href="#/data" onClick={event => navigate('data', event)}>{t('Sao lưu dữ liệu')} <ArrowUpRight size={13} /></a><a href="https://github.com/25020616/HealthyCalculator" target="_blank" rel="noopener noreferrer">{t('Mã nguồn GitHub')} <ArrowUpRight size={13} /></a><a href="https://giahuydevtrai.online/">Gia Huy <ArrowUpRight size={13} /></a></footer>
    {search && <QuickSearch recipes={recipes} catalog={catalog} loading={catalogStatus === 'loading'} onClose={() => setSearch(false)} onFood={useFood} onRecipe={useRecipe} onFloss={() => selectPortion('floss:' + sampleFloss.id)} />}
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

function CalculatorView({ items, onItemsChange, summaryDate, onDateChange, recipes, goRecipes, journal, catalog }: {
  items: MealDraftItem[]
  onItemsChange: (items: MealDraftItem[]) => void
  summaryDate: string
  onDateChange: (date: string) => void
  recipes: Recipe[]
  goRecipes: () => void
  journal: ReturnType<typeof useJournal>
  catalog: Catalog
}) {
  const { t, locale, formatDate, formatNumber } = useI18n()
  const [savedId, setSavedId] = useState<string>()
  const [viewed, setViewed] = useState<JournalEntry>()
  const [scopeOpen, setScopeOpen] = useState(false)
  const [selection, setSelection] = useState<ServingSelection>()
  const reduced = useReducedMotion()
  function jumpTo(id: string, focusId = id) {
    const panel = document.getElementById(id)
    document.getElementById(focusId)?.focus({ preventScroll: true })
    panel?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  }

  const resolvedItems = items.map(item => resolveMealItem(item, catalog, recipes, locale, t))
  const amounts = resolvedItems.flatMap(item => item.nutrients ? [item.nutrients] : [])
  const draft = amounts.length > 0 && amounts.length === resolvedItems.length ? sumNutrients(amounts) : null
  const resolveLegacy = useMemo(() => makeLegacyResolver(catalog, recipes, sampleFloss), [catalog, recipes])
  const day = useMemo(() => summarizeDay(journal.entries, summaryDate, resolveLegacy), [journal.entries, summaryDate, resolveLegacy])
  const entriesForDay = useMemo(() => journal.entries.filter(entry => entry.date === summaryDate), [journal.entries, summaryDate])
  const selectedEntry = selection && entriesForDay.find(entry => entry.id === selection.entryId)
  const serving = selectedEntry && getSelectedServing(selectedEntry, selection?.itemIndex, resolveLegacy)
  const dateOptions = { day: '2-digit', month: '2-digit', year: 'numeric' } as const
  const caption = formatDate(parseDailyPlanDate(summaryDate) ?? new Date(), dateOptions)
  const scopeCaption = serving ? serving.label + ' · ' + formatNumber(serving.grams) + ' g' : caption
  const displayed = serving ? serving.values : day.nutrients
  const viewedNutrients = viewed && (viewed.nutrients ?? resolveLegacy(viewed))

  function changeDate(date: string) {
    if (date !== summaryDate) setSelection(undefined)
    onDateChange(date)
  }

  function saveMeal(date: string) {
    if (!draft) return false
    const entry = journal.addMeal({
      items: resolvedItems.map(({ label, grams, nutrients }) => ({ label, grams, nutrients: nutrients ?? undefined })),
      nutrients: draft,
      date,
    })
    if (!entry) return false
    changeDate(date)
    setSelection(undefined)
    setSavedId(entry.id)
    onItemsChange([])
    return true
  }

  return <>
    <Heading label="Tổng quan dinh dưỡng" title="Bữa ăn của bạn," accent="tính theo gram." description="Tính dinh dưỡng theo khẩu phần và xem lại những món bạn đã lưu."
      actions={<>
        <SummaryDatePicker date={summaryDate} onChange={changeDate} />
        <Button onClick={() => jumpTo('saved-portions')}><History size={16} /> {t('Xem nhật ký')}</Button>
        <Button variant="primary" onClick={() => jumpTo('portion-panel', 'new-serving-food')}><Plus className="primary-plus" size={17} /> {t('Soạn khẩu phần')}</Button>
      </>} />
    <motion.div className="nutrition-stats" variants={cascade} aria-label={t(serving ? 'Thông tin khẩu phần' : 'Tổng hợp trong ngày')}>
      <Metric lead label={serving ? 'Calo khẩu phần' : 'Tổng calo'} value={displayed?.kcal}
        unit="kcal" caption={scopeCaption}
        icon={<Flame size={16} />}
        switcher onOpen={() => setScopeOpen(true)} />
      <Metric label="Đạm" value={displayed?.protein} unit="g" caption={scopeCaption} color={macros[0].color} onOpen={() => jumpTo('composition-panel')} />
      <Metric label="Carbohydrate" value={displayed?.carbs} unit="g" caption={scopeCaption} color={macros[1].color} onOpen={() => jumpTo('composition-panel')} />
      <Metric label="Chất béo" value={displayed?.fat} unit="g" caption={scopeCaption} color={macros[2].color} onOpen={() => jumpTo('composition-panel')} />
    </motion.div>
    <Journal entries={journal.entries} selectedDate={summaryDate} onSelectDate={changeDate}
      remove={journal.remove} restore={journal.restore} onView={setViewed} resolveLegacy={resolveLegacy} />
    <RevealRow className="calculator-grid">
      <MealEditor items={resolvedItems} catalog={catalog} recipes={recipes} date={summaryDate} energy={draft?.kcal} onDateChange={changeDate}
        onChange={next => { setSavedId(undefined); onItemsChange(next) }} onSave={saveMeal}
        savedNotice={journal.entries.some(entry => entry.id === savedId && entry.date === summaryDate)} />
      <Card className="card-inner chart-card" id="composition-panel" tabIndex={-1} aria-label={t(serving ? 'Thành phần khẩu phần' : 'Thành phần trong ngày')}>
        <div className="panel-head meal-composition-head">
          <div>
            <p className="eyebrow">{t(serving ? 'Thành phần khẩu phần' : 'Thành phần trong ngày')}</p>
            <h2>{t('Đạm, carb và chất béo')}</h2>
            <p className="daily-summary-meta">{serving ? scopeCaption : t('{count} khẩu phần đã lưu · {date}', { count: day.count, date: caption })}</p>
          </div>
          <span className="panel-icon"><FlaskConical size={21} /></span>
        </div>
        {day.count > 0 ? <Composition key={selectedEntry ? selectedEntry.id + ':' + selection?.itemIndex : summaryDate} values={displayed} /> : <Empty title={t('Chưa lưu khẩu phần nào trong ngày này.')} />}
        {serving?.estimated && serving.values && <p className="daily-summary-meta">{t('Mục cũ được ước tính từ dữ liệu hiện tại.')}</p>}
        {!serving && day.incomplete && <p className="daily-summary-warning" role="status">{t('Một số khẩu phần thiếu dữ liệu. Tổng của chất bị thiếu hiện dấu —.')}</p>}
        {day.count > 0 && <p className="chart-foot">{t('Chất xơ đã nằm trong tổng carbohydrate. Dấu — chỉ giá trị chưa có dữ liệu.')}</p>}
      </Card>
    </RevealRow>
    {scopeOpen && <ServingScope entries={entriesForDay} selected={serving ? selection : undefined} onClose={() => setScopeOpen(false)} onSelect={next => {
      setSelection(next)
      setScopeOpen(false)
    }} />}
    {viewed && <Dialog title={t('Thành phần khẩu phần')} onClose={() => setViewed(undefined)}>
      <p className="daily-summary-meta">{viewed.label} · {formatDate(parseDailyPlanDate(viewed.date) ?? new Date(), dateOptions)}</p>
      {viewedNutrients ? <>
        <p className="meal-energy">{t('Năng lượng khẩu phần')} <strong>{viewedNutrients.kcal == null ? '—' : formatNumber(viewedNutrients.kcal)} kcal</strong></p>
        <Composition values={viewedNutrients} />
      </> : <Empty title={t('Chưa đủ dữ liệu')} />}
    </Dialog>}
    <RevealRow>
      <EnergyNeeds loggedKcal={day.nutrients?.kcal} loggedIncomplete={day.incomplete} dateLabel={caption} />
    </RevealRow>
    <RevealRow>
      <Card className="card-inner helper-card">
        <span className="panel-icon"><Soup size={22} /></span>
        <div><h2>{t('Ruốc ức gà nhà bạn làm khác?')}</h2><p>{t('Dùng khối lượng nguyên liệu và số gram ruốc sau khi làm, hoặc nhập trực tiếp tỷ lệ gram ức gà trên mỗi gram ruốc.')}</p></div>
        <Button onClick={goRecipes}>{t('Tùy chỉnh công thức')} <ChevronRight size={16} /></Button>
      </Card>
    </RevealRow>
  </>
}

function Metric({ label, value, unit, lead, color, icon, caption, switcher, onOpen }: { label: string; value?: NutrientAmount; unit?: string; lead?: boolean; color?: string; icon?: React.ReactNode; caption: string; switcher?: boolean; onOpen: () => void }) {
  const { t, formatNumber } = useI18n()
  return <Card className={'metric ' + (lead ? 'metric-lead' : '')}>
    <div className="metric-top">
      <span className="metric-label">{icon ?? <span className="macro-dot" style={{ background: color }} />}{t(label)}</span>
      <Button variant="icon" className="card-expand" onClick={onOpen} aria-haspopup={switcher ? 'dialog' : undefined}
        aria-label={switcher ? t('Chọn khẩu phần để xem') : t('Chi tiết {label}', { label: t(label) })}>
        {switcher ? <MoreHorizontal size={17} /> : <ArrowUpRight size={14} />}
      </Button>
    </div>
    <strong>{value == null ? '—' : <Count value={value} format={formatNumber} />}{unit && <> <small>{unit}</small></>}</strong>
    <div className="metric-footer">
      <small className="metric-caption" title={caption}>{caption}</small>
      {switcher && <Button variant="quiet" className="metric-serving-shortcut" onClick={onOpen} aria-haspopup="dialog">
        {t('Xem kcal từng món')}
      </Button>}
    </div>
  </Card>
}

function Composition({ values }: { values: Omit<Nutrients, 'kcal'> | null }) {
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
          <label className="search-field"><Search size={17} /><input type="search" aria-label={t('Lọc thực phẩm')} value={query} onChange={event => { setQuery(event.target.value); setPage(0) }} placeholder={t('Ví dụ: trứng luộc, cá hồi nướng')} /></label>
          <GlassSelect
            ariaLabel={t('Bộ dữ liệu')}
            value={source}
            onChange={(next: FoodSource | 'all') => { setSource(next); setPage(0) }}
            options={[
              { value: 'all', label: t('Tất cả nguồn') },
              ...Object.entries(foodSources).map(([id, name]) => ({ value: id as FoodSource, label: name })),
            ]}
          />
        </div>
      </div>
      {visible.length ? <div className="table-wrap"><table>
        <thead><tr>{['Thực phẩm', 'kcal', 'Đạm (g)', 'Carb (g)', 'Béo (g)', 'Xơ (g)', 'Nguồn'].map(label => <th key={label} scope="col">{t(label)}</th>)}<th scope="col"><span className="sr-only">{t('Thao tác')}</span></th></tr></thead>
        <tbody>{visible.map(food => <tr key={food.id}>
          <th scope="row"><strong>{foodName(food, locale)}</strong>{(locale === 'vi' || food.vi !== food.name) && <small>{foodBasis(food, t, locale)}</small>}</th>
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
    ...foods.slice(0, 12).map(food => ({ id: food.id, name: foodName(food, locale), note: foodBasis(food, t, locale), action: () => onFood(food) })),
  ].slice(0, 14)
  return <Dialog title={t('Tìm thực phẩm hoặc công thức')} onClose={onClose}>
    <form onSubmit={event => { event.preventDefault(); results[0]?.action() }}>
      <label className="search-field"><Search size={18} /><input type="search" autoFocus aria-label={t('Tra cứu nhanh')} placeholder={t('Ví dụ: ruốc ức gà, phở')} value={query} onChange={event => setQuery(event.target.value)} /></label>
      {loading && <p className="catalog-muted" role="status">{t('Đang tải toàn bộ kho USDA…')}</p>}
      <div className="quick-results">{results.length ? results.map(result => <Button key={result.id} variant="quiet" onClick={result.action}>
        <span><strong>{result.name}</strong><small>{result.note}</small></span><ChevronRight size={17} />
      </Button>) : <Empty title={t('Không có kết quả')} />}</div>
    </form>
  </Dialog>
}
