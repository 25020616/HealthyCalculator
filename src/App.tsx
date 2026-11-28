import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowUpRight, BookOpen, Calculator, Check, ChevronRight, CircleHelp, Database, Flame, FlaskConical, LayoutDashboard, Leaf, Plus, Search, Soup, Utensils } from 'lucide-react'
import { foods, fdcFoodUrl, recipePer100g, scaleNutrients, sources, type Food, type Nutrients } from './nutrition'
import { format, loadRecipes, normalize, storeRecipes, type Recipe } from './model'
import { Button, Card, Count, Dialog, Empty, RevealRow, Tabs, cascade, ease, rise, spring, still } from './ui'
import { Recipes } from './Recipes'
import { Journal } from './Journal'
import { localDateKey, useJournal } from './journal-model'
import './overview-motion.css'

const views = [
  { id: 'calculator', label: 'Tổng quan', icon: <LayoutDashboard size={15} /> },
  { id: 'foods', label: 'Thực phẩm', icon: <Database size={16} /> },
  { id: 'recipes', label: 'Công thức của tôi', icon: <Soup size={16} /> },
  { id: 'guide', label: 'Nguồn & hướng dẫn', icon: <BookOpen size={16} /> },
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
  const [view, setView] = useState<View>(readRoute)
  const [recipes, setRecipes] = useState(loadRecipes)
  const [selected, setSelected] = useState(firstPortion)
  const [grams, setGrams] = useState('100')
  const [search, setSearch] = useState(false)
  const [storageFailed, setStorageFailed] = useState(false)
  const journal = useJournal()
  const reduced = useReducedMotion()
  const main = useRef<HTMLElement>(null)
  const firstRoute = useRef(true)
  const save = (next: Recipe[]) => {
    setRecipes(next)
    setStorageFailed(!storeRecipes(next))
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
    if (firstRoute.current) { firstRoute.current = false; return }
    document.title = (views.find(item => item.id === view)?.label ?? '') + ' · HealthyCalculator'
  }, [view])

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
    <a href="#main" className="skip" onClick={event => { event.preventDefault(); main.current?.focus() }}>Đến nội dung chính</a>
    <motion.header className="chrome" {...boot(0)}>
      <div className="chrome-top">
        <motion.a className="brand" href="#/calculator" onClick={event => navigate('calculator', event)} {...boot(.04)}>
          <motion.span className="brand-mark" initial={reduced ? false : { scale: .7, rotate: -18 }} animate={{ scale: 1, rotate: 0 }} transition={spring}><Leaf size={21} /></motion.span>
          <span>Healthy<em>Calculator</em><small>DINH DƯỠNG THEO KHẨU PHẦN</small></span>
        </motion.a>
        <Button variant="quiet" className="chrome-search" aria-label="Tìm thực phẩm hoặc công thức" onClick={() => setSearch(true)} {...boot(.10)}><Search size={17} /><span>Tìm thực phẩm hoặc công thức</span><kbd>Ctrl K</kbd></Button>
        <motion.a className="chrome-back" href="https://giahuydevtrai.online/" aria-label="Về portfolio Gia Huy" {...boot(.15)}><ArrowLeft size={14} /><span>Gia Huy</span></motion.a>
      </div>
      <motion.div className="chrome-bottom" {...boot(.20)}>
        <Tabs view={view} links={views} onNavigate={(event, id) => navigate(id, event)} />
        <span className="source-tag"><span aria-hidden /> USDA FoodData Central</span>
      </motion.div>
    </motion.header>
    <main className="app-main" tabIndex={-1} ref={main} id="main">
      {(storageFailed || journal.storageIssue) && <p className="storage-warning" role="status">Trình duyệt chưa lưu được dữ liệu. Các thay đổi hiện chỉ có hiệu lực trong phiên này.</p>}
      <AnimatePresence mode="wait" onExitComplete={() => main.current?.focus({ preventScroll: true })}>
        <motion.div key={view} className="page-view" variants={cascade} initial={reduced ? false : 'hidden'} animate="visible"
          exit={reduced ? { opacity: 1, transition: { duration: 0 } } : { opacity: 0, scale: .988, y: -8, filter: 'blur(10px)', transition: { duration: .14, ease: 'easeOut' } }}>
          {view === 'calculator' && <CalculatorView selected={selected} grams={grams} setGrams={setGrams} recipes={recipes} onSelect={setSelected} goRecipes={() => navigate('recipes')} journal={journal} />}
          {view === 'foods' && <Foods onUse={useFood} />}
          {view === 'recipes' && <>
            <Heading label="Công thức của tôi" title="Cân theo" accent="cách bạn làm." description="Lưu lượng nguyên liệu và khối lượng thành phẩm để dùng lại mỗi lần cân khẩu phần." />
            <Recipes recipes={recipes} onSave={recipe => save(recipes.some(item => item.id === recipe.id) ? recipes.map(item => item.id === recipe.id ? recipe : item) : [...recipes, recipe])}
              onRemove={id => { save(recipes.filter(recipe => recipe.id !== id)); if (selected.kind === 'recipe' && selected.id === id) setSelected(firstPortion) }} onUse={useRecipe} />
          </>}
          {view === 'guide' && <Guide />}
        </motion.div>
      </AnimatePresence>
    </main>
    <footer className="app-footer"><span><Leaf size={14} /> HealthyCalculator</span><span>Công thức và nhật ký lưu trên trình duyệt này.</span><a href="https://giahuydevtrai.online/">Gia Huy <ArrowUpRight size={13} /></a></footer>
    {search && <QuickSearch recipes={recipes} onClose={() => setSearch(false)} onFood={useFood} onRecipe={useRecipe} onFloss={() => selectPortion({ kind: 'floss', id: sampleFloss.id })} />}
  </>
}

function Heading({ label, title, accent, description, actions }: { label: string; title: string; accent: string; description: string; actions?: React.ReactNode }) {
  const reduced = useReducedMotion()
  return <motion.header className="page-heading" variants={reduced ? still : rise}>
    <div className="hero-copy">
      <p className="eyebrow"><span aria-hidden />{label}</p>
      <h1 className="hero-title"><motion.span variants={reduced ? still : rise}>{title}</motion.span>{' '}<motion.em className="hero-accent" variants={reduced ? still : {
        hidden: { opacity: 0, y: 7, filter: 'blur(8px)' },
        visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: .39, delay: .05, ease } },
      }}>{accent}</motion.em></h1>
      <p className="hero-description">{description}</p>
    </div>
    {actions && <div className="hero-actions">{actions}</div>}
  </motion.header>
}

function CalculatorView({ selected, grams, setGrams, recipes, onSelect, goRecipes, journal }: {
  selected: Portion
  grams: string
  setGrams: (value: string) => void
  recipes: Recipe[]
  onSelect: (value: Portion) => void
  goRecipes: () => void
  journal: ReturnType<typeof useJournal>
}) {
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
  const food = selected.kind === 'food' ? foods.find(item => item.id === selected.id) : undefined
  const recipe = selected.kind === 'floss' ? sampleFloss : selected.kind === 'recipe' ? recipes.find(item => item.id === selected.id) : undefined
  const per100 = food?.nutrients ?? (recipe ? recipePer100g(recipe.ingredients, recipe.yieldGrams) : null)
  const amount = Number(grams)
  const portion = per100 && grams.trim() && amount > 0 && amount <= 100000 ? scaleNutrients(per100, amount) : null
  const selectedValue = selected.kind + ':' + selected.id
  const selectedName = food?.vi ?? recipe?.name
  const caption = portion && selectedName ? `${format(amount)} g · ${selectedName}` : 'Chọn khẩu phần để xem chi tiết'

  return <>
    <Heading label="Tổng quan dinh dưỡng" title="Bữa ăn của bạn," accent="tính theo gram." description="Tính dinh dưỡng theo khẩu phần và xem lại những món bạn đã lưu."
      actions={<>
        <Button onClick={() => jumpTo('portion-panel')}><Calculator size={16} /> Chỉnh khẩu phần</Button>
        <Button variant="primary" disabled={!portion || !selectedName} onClick={() => setLogOpen(true)}><Plus className="primary-plus" size={17} /> Lưu khẩu phần</Button>
      </>} />
    <motion.div className="nutrition-stats" variants={cascade} aria-label="Thông tin khẩu phần">
      <Metric lead label="Năng lượng" value={portion?.kcal} unit="kcal" caption={caption} icon={<Flame size={16} />} onOpen={() => jumpTo('portion-panel')} />
      <Metric label="Đạm" value={portion?.protein} unit="g" caption={caption} color={macros[0].color} onOpen={() => jumpTo('composition-panel')} />
      <Metric label="Carbohydrate" value={portion?.carbs} unit="g" caption={caption} color={macros[1].color} onOpen={() => jumpTo('composition-panel')} />
      <Metric label="Chất béo" value={portion?.fat} unit="g" caption={caption} color={macros[2].color} onOpen={() => jumpTo('composition-panel')} />
    </motion.div>
    <Journal entries={journal.entries} remove={journal.remove} restore={journal.restore} />
    <RevealRow className="calculator-grid">
      <Card className="card-inner portion-card" id="portion-panel" tabIndex={-1} aria-label="Thực phẩm và khối lượng">
        <div className="panel-head"><div><p className="eyebrow">Khẩu phần</p><h2>Thực phẩm &amp; khối lượng</h2></div><span className="panel-icon"><Utensils size={21} /></span></div>
        <div className="portion-fields">
          <label>Thực phẩm hoặc công thức
            <select value={selectedValue} onChange={event => {
              const [kind, id] = event.target.value.split(':')
              onSelect({ kind: kind as Portion['kind'], id })
            }}>
              <optgroup label="Thực phẩm USDA">{foods.map(item => <option value={'food:' + item.id} key={item.id}>{item.vi}</option>)}</optgroup>
              <optgroup label="Công thức"><option value={'floss:' + sampleFloss.id}>{sampleFloss.name}</option>{recipes.map(item => <option key={item.id} value={'recipe:' + item.id}>{item.name}</option>)}</optgroup>
            </select>
          </label>
          <label>Khối lượng phần ăn
            <span className="amount-field"><input type="number" inputMode="decimal" min=".01" max="100000" step="any" value={grams} onChange={event => setGrams(event.target.value)} placeholder="100" /><span aria-hidden>g</span></span>
          </label>
        </div>
        <div className="portion-note">
          <span className="note-icon"><CircleHelp size={17} /></span>
          <div>
            <strong>{food?.vi ?? recipe?.name ?? 'Chọn một thực phẩm'}</strong>
            <p>{food?.basis ?? (selected.kind === 'floss' ? 'Mẫu minh họa: 300 g ức gà đã nướng cho 100 g ruốc. Tỷ lệ 3 g/g là ví dụ và có thể khác tùy cách làm.' : recipe ? 'Ước tính từ nguyên liệu bạn khai báo và khối lượng món sau chế biến.' : 'Chọn dữ liệu phù hợp với cách cân và chế biến.')}</p>
            {food && <a className="inline-link" href={fdcFoodUrl(food.fdcId)} target="_blank" rel="noopener noreferrer">Hồ sơ USDA #{food.fdcId} <ArrowUpRight size={14} /></a>}
            {recipe && <Button variant="quiet" className="note-action" onClick={goRecipes}>Mở công thức <ChevronRight size={15} /></Button>}
          </div>
        </div>
        {!portion && <p className="validation" role="status">Nhập khối lượng lớn hơn 0 g và không quá 100.000 g.</p>}
      </Card>
      <Card className="card-inner chart-card" id="composition-panel" tabIndex={-1} aria-label="Thành phần khẩu phần">
        <div className="panel-head"><div><p className="eyebrow">Thành phần khẩu phần</p><h2>Đạm, carb và chất béo</h2></div><span className="panel-icon"><FlaskConical size={21} /></span></div>
        <Composition values={portion} />
        <p className="chart-foot">Tỷ trọng theo gram của ba nhóm chất trong phần ăn. Chất xơ được hiển thị riêng và đã nằm trong tổng carbohydrate.</p>
      </Card>
    </RevealRow>
    <RevealRow>
      <Card className="card-inner helper-card">
        <span className="panel-icon"><Soup size={22} /></span>
        <div><h2>Ruốc ức gà nhà bạn làm khác?</h2><p>Dùng khối lượng nguyên liệu và số gram ruốc sau khi làm, hoặc nhập trực tiếp tỷ lệ gram ức gà trên mỗi gram ruốc.</p></div>
        <Button onClick={goRecipes}>Tùy chỉnh công thức <ChevronRight size={16} /></Button>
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
        {Boolean(saved) && <motion.div className="journal-toast" initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}><Check size={17} /> Đã thêm vào nhật ký.</motion.div>}
      </AnimatePresence>
    </div>
  </>
}

function LogPortion({ name, grams, onSave, onClose }: { name: string; grams: number; onSave: (date: string) => boolean; onClose: () => void }) {
  const today = localDateKey()
  const [invalid, setInvalid] = useState(false)
  return <Dialog title="Lưu khẩu phần" onClose={onClose}>
    <form className="log-form" onSubmit={event => {
      event.preventDefault()
      const date = new FormData(event.currentTarget).get('date')
      setInvalid(typeof date !== 'string' || !onSave(date))
    }}>
      <div className="portion-note"><span className="note-icon"><Utensils size={17} /></span><div><strong>{name}</strong><p>{format(grams)} g</p></div></div>
      <label>Ngày ăn<input name="date" type="date" required max={today} defaultValue={today} onChange={() => setInvalid(false)} /></label>
      {invalid && <p className="validation" role="alert">Kiểm tra ngày và khối lượng trước khi lưu.</p>}
      <Button type="submit" variant="primary"><Plus className="primary-plus" size={16} /> Thêm vào nhật ký</Button>
    </form>
  </Dialog>
}

function Metric({ label, value, unit, lead, color, icon, caption, onOpen }: { label: string; value?: number; unit: string; lead?: boolean; color?: string; icon?: React.ReactNode; caption: string; onOpen: () => void }) {
  return <Card className={'metric ' + (lead ? 'metric-lead' : '')}>
    <div className="metric-top">
      <span className="metric-label">{icon ?? <span className="macro-dot" style={{ background: color }} />}{label}</span>
      <Button variant="icon" className="card-expand" onClick={onOpen} aria-label={'Chi tiết ' + label.toLowerCase()}><ArrowUpRight size={14} /></Button>
    </div>
    <strong>{value === undefined ? '—' : <Count value={value} format={format} />} <small>{unit}</small></strong>
    <small className="metric-caption" title={caption}>{caption}</small>
  </Card>
}

function Composition({ values }: { values: Nutrients | null }) {
  const [active, setActive] = useState<(typeof macros)[number]['key']>()
  const reduced = useReducedMotion()
  const total = values ? values.protein + values.carbs + values.fat : 0
  let offset = 0
  const segments = macros.map(macro => {
    const value = values?.[macro.key] ?? 0
    const proportion = total ? value / total * 100 : 0
    const start = offset
    offset += proportion
    return { ...macro, value, proportion, start }
  })
  const focus = segments.find(segment => segment.key === active)

  return <div className="composition">
    <div className="donut">
      <svg viewBox="0 0 160 160" role="img" aria-label="Biểu đồ thành phần của khẩu phần">
        <circle cx="80" cy="80" r="63" stroke="var(--track)" strokeWidth="12" fill="none" />
        {segments.filter(segment => segment.proportion > 0).map(segment => <motion.circle key={segment.key} cx="80" cy="80" r="63"
          transform="rotate(-90 80 80)" pathLength="100" stroke={segment.color} strokeWidth="12" fill="none"
          strokeDashoffset={-segment.start} initial={reduced ? false : { strokeDasharray: '0 100' }}
          animate={{ strokeDasharray: Math.max(.12, segment.proportion - (segment.proportion < 100 ? .8 : 0)) + ' 100',
            opacity: !active || active === segment.key ? 1 : .23 }} transition={{ duration: reduced ? 0 : .43, ease }}
          onPointerEnter={() => setActive(segment.key)} onPointerLeave={() => setActive(undefined)} />)}
      </svg>
      <div className="donut-label"><strong>{values ? format(focus ? focus.value : total) : '—'} <small>g</small></strong><span>{focus?.label ?? 'Tổng ba nhóm chất'}</span></div>
    </div>
    <div className="macro-list" aria-label="Chi tiết các chất dinh dưỡng">
      {segments.map(segment => <motion.button key={segment.key} type="button" className="macro-row" aria-pressed={active === segment.key} onClick={() => setActive(active === segment.key ? undefined : segment.key)}
        whileTap={reduced ? undefined : { scale: .96 }} transition={spring}
        onPointerEnter={event => { if (event.pointerType === 'mouse') setActive(segment.key) }} onPointerLeave={() => setActive(undefined)}
        onFocus={() => setActive(segment.key)} onBlur={() => setActive(undefined)}>
        <span className="macro-dot" style={{ background: segment.color }} /><span>{segment.label}</span><strong>{values ? format(segment.value) : '—'} g</strong>
      </motion.button>)}
      <div className="fiber-row"><span>Chất xơ</span><strong>{values ? format(values.fiber) : '—'} g</strong></div>
    </div>
  </div>
}

function Foods({ onUse }: { onUse: (food: Food) => void }) {
  const [query, setQuery] = useState('')
  const visible = foods.filter(food => normalize(food.vi + ' ' + food.name + ' ' + food.basis).includes(normalize(query.trim())))
  return <>
    <Heading label="Dữ liệu USDA" title="Tra cứu" accent="thực phẩm." description="Chọn đúng loại và tình trạng chế biến. Các số dưới đây tính trên 100 g phần ăn được." />
    <Card className="card-inner foods-card">
      <div className="foods-header"><h2>{visible.length} thực phẩm</h2><label className="search-field"><Search size={17} /><input type="search" aria-label="Lọc thực phẩm" value={query} onChange={event => setQuery(event.target.value)} placeholder="Ví dụ: ức gà, cơm, đậu phụ" /></label></div>
      {visible.length ? <div className="table-wrap"><table>
        <thead><tr><th scope="col">Thực phẩm</th><th scope="col">kcal</th><th scope="col">Đạm (g)</th><th scope="col">Carb (g)</th><th scope="col">Béo (g)</th><th scope="col">Xơ (g)</th><th scope="col">Nguồn</th><th scope="col"><span className="sr-only">Thao tác</span></th></tr></thead>
        <tbody>{visible.map(food => <tr key={food.id}>
          <th scope="row"><strong>{food.vi}</strong><small>{food.basis}</small></th>
          {(['kcal', 'protein', 'carbs', 'fat', 'fiber'] as const).map(key => <td key={key}>{format(food.nutrients[key])}</td>)}
          <td><a className="inline-link" href={fdcFoodUrl(food.fdcId)} target="_blank" rel="noopener noreferrer" aria-label={'USDA, ' + food.vi}>USDA <ArrowUpRight size={13} /></a></td>
          <td><Button variant="quiet" onClick={() => onUse(food)} aria-label={'Tính khẩu phần ' + food.vi}>Tính <ChevronRight size={14} /></Button></td>
        </tr>)}</tbody>
      </table></div> : <Empty title="Chưa tìm thấy thực phẩm" detail="Thử tên ngắn hơn hoặc gõ không dấu." />}
    </Card>
  </>
}

function Guide() {
  return <>
    <Heading label="Cách tính và tài liệu" title="Hiểu số liệu," accent="hiểu bữa ăn." description="Đối chiếu nguồn và chọn dữ liệu phù hợp với món bạn thực sự ăn." />
    <div className="guide-grid">
      <Card className="card-inner guide-content">
        <h2>Cách dùng máy tính</h2>
        <ol>
          <li><strong>Khớp tình trạng chế biến.</strong> Dùng hồ sơ sống khi cân nguyên liệu sống và hồ sơ đã nấu khi cân phần đã nấu.</li>
          <li><strong>Cân phần ăn được.</strong> Với một thực phẩm, giá trị khẩu phần bằng số liệu trên 100 g nhân với khối lượng thực tế rồi chia 100.</li>
          <li><strong>Cân mẻ sau khi nấu.</strong> Với công thức, cộng dinh dưỡng của nguyên liệu rồi phân bổ theo khối lượng thành phẩm. Ước tính có thể lệch nếu bỏ nước, dầu hoặc phần nguyên liệu sau khi nấu.</li>
        </ol>
        <h2>Thói quen ăn uống</h2>
        <p>Ăn đủ và đa dạng, chẳng hạn phối hợp rau củ, trái cây, ngũ cốc, đậu và các nguồn đạm khác. Nhu cầu thay đổi theo độ tuổi, giai đoạn phát triển và mức vận động.</p>
        <p>Nếu cần tư vấn cá nhân về dinh dưỡng hoặc cơ thể đang phát triển, hãy trao đổi với chuyên gia y tế và người lớn bạn tin tưởng.</p>
        <a className="inline-link" href={whoYouth} target="_blank" rel="noopener noreferrer">WHO · Sức khỏe tuổi vị thành niên <ArrowUpRight size={15} /></a>
      </Card>
      <Card className="card-inner guide-content">
        <h2>Nguồn dữ liệu</h2>
        <div className="source-links">{[...sources, { name: 'WHO · Healthy diet', url: whoNutrition, description: 'Nguyên tắc ăn đủ, đa dạng và phù hợp với từng giai đoạn phát triển.' }].map(source => <a href={source.url} key={source.url} target="_blank" rel="noopener noreferrer">
          <strong>{source.name} <ArrowUpRight size={14} /></strong><small>{source.description}</small>
        </a>)}</div>
      </Card>
    </div>
  </>
}

function QuickSearch({ recipes, onClose, onFood, onRecipe, onFloss }: {
  recipes: Recipe[]; onClose: () => void; onFood: (food: Food) => void; onRecipe: (recipe: Recipe) => void; onFloss: () => void
}) {
  const [query, setQuery] = useState('')
  const term = normalize(query.trim())
  const results = [
    ...(normalize(sampleFloss.name).includes(term) ? [{ id: 'floss', name: sampleFloss.name, note: 'Công thức minh họa', action: onFloss }] : []),
    ...recipes.filter(recipe => normalize(recipe.name).includes(term)).map(recipe => ({ id: 'recipe:' + recipe.id, name: recipe.name, note: 'Công thức của tôi', action: () => onRecipe(recipe) })),
    ...foods.filter(food => normalize(food.vi + ' ' + food.name).includes(term)).map(food => ({ id: food.id, name: food.vi, note: food.basis, action: () => onFood(food) })),
  ]
  return <Dialog title="Tìm thực phẩm hoặc công thức" onClose={onClose}>
    <form onSubmit={event => { event.preventDefault(); results[0]?.action() }}>
      <label className="search-field"><Search size={18} /><input type="search" autoFocus aria-label="Tra cứu nhanh" placeholder="Ví dụ: ruốc ức gà" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <div className="quick-results">{results.length ? results.map(result => <Button key={result.id} variant="quiet" onClick={result.action}>
        <span><strong>{result.name}</strong><small>{result.note}</small></span><ChevronRight size={17} />
      </Button>) : <Empty title="Không có kết quả" />}</div>
    </form>
  </Dialog>
}
