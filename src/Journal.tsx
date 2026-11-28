import { useId, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ArrowUpRight, CalendarDays, ChartNoAxesCombined, ChevronDown, History, List, Trash2, Undo2, Utensils } from 'lucide-react'
import { LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { useI18n } from './i18n'
import { buildCalorieSeries, type JournalEntry } from './journal-model'
import type { Nutrients } from './nutrition'
import { Button, Card, Empty, ease, spring } from './ui'
import './journal.css'

type JournalProps = {
  entries: readonly JournalEntry[]
  remove: (id: string) => void
  restore?: (entry: JournalEntry) => void
  onView?: (entry: JournalEntry) => void
  selectedDate?: string
  onSelectDate?: (date: string) => void
  resolveLegacy?: (entry: JournalEntry) => Nutrients | null
}

const mealCopy = {
  vi: {
    open: 'Xem thành phần dinh dưỡng đã lưu', items: 'Món trong phần ăn', scope: 'Lọc nhật ký theo ngày',
    day: 'Ngày đang chọn', all: 'Tất cả ngày', emptyDay: 'Ngày này chưa có bản ghi. Bạn có thể xem các ngày khác trong Tất cả ngày.',
    chartSelect: (days: number) => `Biểu đồ calories ${days} ngày. Dùng phím mũi tên để xem trước từng ngày và Enter để chọn.`,
  },
  en: {
    open: 'View saved nutrition', items: 'Foods in this portion', scope: 'Filter journal by date',
    day: 'Selected day', all: 'All days', emptyDay: 'There are no entries for this day. Choose All days to see your other entries.',
    chartSelect: (days: number) => `${days}-day calorie chart. Use arrow keys to preview a day and Enter to select it.`,
  },
  ja: {
    open: '保存した栄養情報を見る', items: 'この分量に含まれる食品', scope: '日付で記録を絞り込む',
    day: '選択した日', all: 'すべての日', emptyDay: 'この日の記録はありません。「すべての日」でほかの日の記録を確認できます。',
    chartSelect: (days: number) => `${days}日間のカロリーグラフ。矢印キーで日を確認し、Enter キーで選択できます。`,
  },
  ko: {
    open: '저장한 영양 정보 보기', items: '이 분량에 포함된 음식', scope: '날짜로 일지 필터링',
    day: '선택한 날', all: '모든 날짜', emptyDay: '이날의 기록은 없어요. 모든 날짜를 선택하면 다른 날의 기록을 볼 수 있어요.',
    chartSelect: (days: number) => `${days}일 칼로리 차트. 화살표 키로 날짜를 미리 보고 Enter 키로 선택하세요.`,
  },
}

const ranges = [7, 30, 90] as const
const logScopes = ['day', 'all'] as const
type Range = (typeof ranges)[number]
type LogScope = (typeof logScopes)[number]
const dayOptions = { day: '2-digit', month: '2-digit' } as const
const fullOptions = { day: 'numeric', month: 'long', year: 'numeric' } as const
const entryOptions = { ...dayOptions, year: 'numeric' } as const
const plotWidth = 714
const plotHeight = 195
const chartTop = 8
const chartBottom = plotHeight - 3

type Point = { x: number; y: number }

function smoothLine(points: Point[]) {
  return points.reduce((path, point, index) => {
    if (index === 0) return 'M ' + point.x + ' ' + point.y
    const previous = points[index - 1]
    const middle = (previous.x + point.x) / 2
    return path + ' C ' + middle + ' ' + previous.y + ' ' + middle + ' ' + point.y + ' ' + point.x + ' ' + point.y
  }, '')
}

function niceCalorieStep(maxValue: number) {
  if (maxValue <= 0) return 500
  const raw = maxValue / 4
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const normalized = raw / magnitude
  const multipliers = magnitude >= 100
    ? [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
    : [1, 2, 2.5, 3, 4, 5, 6, 8, 10]
  const factor = multipliers.find(multiplier => multiplier >= normalized) ?? 10
  return Math.max(1, Math.ceil(factor * magnitude))
}

function JournalChart({ entries, selectedDate, onSelectDate, resolveLegacy }: Pick<JournalProps, 'entries' | 'selectedDate' | 'onSelectDate' | 'resolveLegacy'>) {
  const { t, locale, formatNumber, formatDate } = useI18n()
  const [range, setRange] = useState<Range>(7)
  const [hoveredRange, setHoveredRange] = useState<Range>()
  const [active, setActive] = useState<number>()
  const reduce = useReducedMotion()
  const uid = useId().replaceAll(':', '')
  const series = buildCalorieSeries(entries, range, resolveLegacy)
  const total = series.reduce((sum, point) => sum + point.kcal, 0)
  const activeDays = series.filter(point => point.count > 0).length
  const incompleteDays = series.filter(point => point.missing).length
  const hasEntries = activeDays > 0
  const average = activeDays > 0 ? Math.round(total / activeDays) : 0
  const maxKcal = Math.max(...series.map(point => point.kcal), 0)
  const step = niceCalorieStep(maxKcal)
  const maximum = step * 4
  const y = (kcal: number) => chartBottom - (chartBottom - chartTop) * kcal / maximum
  const points = series.map((point, index) => ({
    x: 3 + (plotWidth - 6) * index / (series.length - 1),
    y: y(point.kcal),
  }))
  const line = smoothLine(points)
  const area = line + ' L ' + (plotWidth - 3) + ' ' + chartBottom + ' L 3 ' + chartBottom + ' Z'
  const focused = active === undefined ? undefined : series[active]
  const marker = active === undefined ? undefined : points[active]
  const selectedIndex = selectedDate ? series.findIndex(point => point.key === selectedDate) : -1
  const selectedPoint = selectedIndex >= 0 ? points[selectedIndex] : undefined
  const startingIndex = selectedIndex >= 0 ? selectedIndex : series.length - 1
  const labelPositions = Array.from({ length: 5 }, (_, i) => Math.round((series.length - 1) * i / 4))
  const ticks = Array.from({ length: 5 }, (_, i) => (4 - i) * step)
  const indicator = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 460, damping: 36 }

  function pointIndex(element: HTMLDivElement, clientX: number) {
    const bounds = element.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (clientX - bounds.left) / bounds.width))
    return Math.round(x * (series.length - 1))
  }

  function pointAt(event: PointerEvent<HTMLDivElement>) {
    setActive(pointIndex(event.currentTarget, event.clientX))
  }

  function moveSelection(event: KeyboardEvent<HTMLDivElement>) {
    const current = active ?? startingIndex
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault()
        setActive(Math.max(0, current - 1))
        break
      case 'ArrowRight':
        event.preventDefault()
        setActive(Math.min(series.length - 1, current + 1))
        break
      case 'Home':
        event.preventDefault()
        setActive(0)
        break
      case 'End':
        event.preventDefault()
        setActive(series.length - 1)
        break
      case 'Escape':
        setActive(undefined)
        break
      case 'Enter':
        if (onSelectDate) {
          event.preventDefault()
          onSelectDate(series[current].key)
        }
        break
    }
  }

  return <Card className="journal-panel journal-chart-panel card-inner">
    <div className="journal-head">
      <div>
        <p className="eyebrow">{t('Lịch sử')}</p>
        <h2>{t('Lịch sử calories theo từng ngày')}</h2>
      </div>
      <LayoutGroup id={uid + '-range'}>
        <div className="journal-ranges" role="group" aria-label={t('Khoảng thời gian')} onPointerLeave={() => setHoveredRange(undefined)}>
          {ranges.map(days => <Button key={days} variant="quiet" aria-pressed={range === days}
            onPointerEnter={event => { if (event.pointerType !== 'touch') setHoveredRange(days) }}
            onFocus={() => setHoveredRange(days)} onBlur={() => setHoveredRange(undefined)}
            onClick={() => { setRange(days); setActive(undefined) }}>
            {range === days && <motion.span aria-hidden className="journal-range-pill" layoutId="range-active" transition={reduce ? { duration: 0 } : spring} />}
            {hoveredRange === days && range !== days && <motion.span aria-hidden className="journal-range-ghost" layoutId="range-hover" transition={reduce ? { duration: 0 } : spring} />}
            <span className="journal-range-label">{t('{days} ngày', { days })}</span>
          </Button>)}
        </div>
      </LayoutGroup>
    </div>
    <div className="journal-overall" aria-live="polite">
      <strong>{formatNumber(total)}</strong> <span>{t('kcal / {days} ngày', { days: range })}</span>
    </div>
    <p className="journal-caption">
      {incompleteDays > 0
        ? t('Tổng kcal các món đã lưu từng ngày. Một số mục cũ thiếu dữ liệu kcal không được cộng vào tổng (*).')
        : hasEntries
          ? t('Trung bình {avg} kcal/ngày trong {active} ngày có ghi. Ngày chưa ghi có giá trị 0.', { avg: average, active: activeDays })
          : t('Tổng kcal các món đã lưu theo từng ngày. Ngày chưa ghi có giá trị 0.')}
    </p>
    <div className="journal-chart">
      <div className="journal-y-axis" aria-hidden="true">
        {ticks.map(tick => <span key={tick} style={{ top: (y(tick) / plotHeight * 100) + '%' }}>{formatNumber(tick)}</span>)}
      </div>
      <div className="journal-chart-main">
        <div className="journal-plot" role="group" tabIndex={0} data-date-select={!!onSelectDate || undefined}
          aria-label={onSelectDate ? mealCopy[locale].chartSelect(range) : t('Biểu đồ calories {days} ngày. Dùng phím mũi tên để xem từng ngày.', { days: range })}
          onPointerMove={event => { if (event.pointerType !== 'touch') pointAt(event) }}
          onPointerDown={pointAt}
          onClick={onSelectDate ? event => {
            const index = event.detail === 0 ? active ?? startingIndex : pointIndex(event.currentTarget, event.clientX)
            onSelectDate(series[index].key)
            setActive(index)
          } : undefined}
          onPointerLeave={event => { if (event.pointerType !== 'touch') setActive(undefined) }}
          onFocus={() => setActive(value => value ?? startingIndex)}
          onBlur={() => setActive(undefined)}
          onKeyDown={moveSelection}>
          <svg viewBox={'0 0 ' + plotWidth + ' ' + plotHeight} preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id={uid + '-fill'} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#88a3ff" stopOpacity=".47" />
                <stop offset="100%" stopColor="#88a3ff" stopOpacity=".045" />
              </linearGradient>
              <clipPath id={uid + '-clip'}>
                <motion.rect key={area} x="0" y="0" height={plotHeight}
                  initial={reduce ? false : { width: 0 }} animate={{ width: plotWidth }}
                  transition={{ duration: reduce ? 0 : .7, ease }} />
              </clipPath>
            </defs>
            {ticks.map(tick => <line key={tick} x1={0} x2={plotWidth} y1={y(tick)} y2={y(tick)}
              className="journal-gridline" vectorEffect="non-scaling-stroke" />)}
            {hasEntries && <>
              <path clipPath={'url(#' + uid + '-clip)'} d={area} fill={'url(#' + uid + '-fill)'} />
              <motion.path key={line} d={line} className="journal-curve" vectorEffect="non-scaling-stroke"
                initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: reduce ? 0 : .7, ease }} />
            </>}
            {selectedPoint && <line className="journal-selected-day" x1={selectedPoint.x} x2={selectedPoint.x}
              y1={chartTop} y2={chartBottom} vectorEffect="non-scaling-stroke" />}
            {marker && <>
              <motion.line className="journal-crosshair" y1={chartTop} y2={chartBottom} initial={false}
                animate={{ x1: marker.x, x2: marker.x }} transition={indicator} vectorEffect="non-scaling-stroke" />
              <motion.circle className="journal-marker" r="4.3" initial={false}
                animate={{ cx: marker.x, cy: marker.y }} transition={indicator} vectorEffect="non-scaling-stroke" />
            </>}
          </svg>
          {!hasEntries && <div className="journal-plot-empty"><ChartNoAxesCombined size={19} aria-hidden /><span>{t('Chưa có bản ghi trong khoảng này')}</span></div>}
          {marker && focused && <motion.div className="journal-tooltip" role="status"
            initial={false} animate={{ left: Math.min(84, Math.max(16, marker.x / plotWidth * 100)) + '%' }}
            transition={indicator}>
            <span>{formatDate(focused.date, fullOptions)}</span>
            <strong>{focused.missing && focused.kcal === 0
              ? t('Chưa đủ dữ liệu kcal')
              : t('{kcal} kcal', { kcal: focused.kcal }) + (focused.missing ? ' *' : '')}</strong>
          </motion.div>}
        </div>
        <div className="journal-x-axis" aria-hidden="true">{labelPositions.map(index =>
          <span key={series[index].key} style={{ left: (points[index].x / plotWidth * 100) + '%' }}>{formatDate(series[index].date, dayOptions)}</span>)}</div>
      </div>
    </div>
    <details className="journal-chart-data">
      <summary><List size={15} aria-hidden /> {t('Xem số liệu từng ngày')}</summary>
      <div className="journal-data-scroll" tabIndex={0} role="region" aria-label={t('Số liệu calories theo ngày')}>
        <table>
          <thead><tr><th scope="col">{t('Ngày')}</th><th scope="col">{t('Calories (kcal)')}</th></tr></thead>
          <tbody>{[...series].reverse().map(({ key, date, kcal, missing }) => <tr key={key}>
            <td>{onSelectDate ? <Button className="journal-table-day" variant="quiet" aria-current={key === selectedDate ? 'date' : undefined}
              onClick={() => onSelectDate(key)}><time dateTime={key}>{formatDate(date, fullOptions)}</time></Button>
              : <time dateTime={key}>{formatDate(date, fullOptions)}</time>}</td>
            <td>{missing && kcal === 0 ? '—' : formatNumber(kcal) + (missing ? ' *' : '')}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </details>
  </Card>
}

export function Journal({ entries, remove, restore, onView, selectedDate, onSelectDate, resolveLegacy }: JournalProps) {
  const { t, locale, formatDate } = useI18n()
  const copy = mealCopy[locale]
  const [undo, setUndo] = useState<JournalEntry>()
  const [scope, setScope] = useState<LogScope>('day')
  const [hovered, setHovered] = useState<LogScope>()
  const reduce = useReducedMotion()
  const id = useId()
  const currentDay = scope === 'day' ? selectedDate : undefined
  const filtered = currentDay ? entries.filter(entry => entry.date === currentDay) : entries
  const sorted = [...filtered].sort((a, b) => b.date.localeCompare(a.date))

  return <div className="journal-layout">
    <JournalChart entries={entries} selectedDate={selectedDate} onSelectDate={onSelectDate} resolveLegacy={resolveLegacy} />
    <Card className="journal-panel journal-log card-inner" id="saved-portions" tabIndex={-1}>
      <div className="journal-head">
        <div><p className="eyebrow">{t('Nhật ký')}</p><h2>{t('Các phần ăn đã lưu')}</h2></div>
        <span className="panel-icon"><History size={19} aria-hidden /></span>
      </div>
      {selectedDate && <div className="journal-log-filter">
        <LayoutGroup id={id + '-scope'}>
          <div className="journal-ranges" role="group" aria-label={copy.scope} onPointerLeave={() => setHovered(undefined)}>
            {logScopes.map(option => <Button key={option} variant="quiet" aria-pressed={scope === option} aria-controls={id + '-entries'}
              onPointerEnter={event => { if (event.pointerType !== 'touch') setHovered(option) }}
              onFocus={() => setHovered(option)} onBlur={() => setHovered(undefined)} onClick={() => setScope(option)}>
              {scope === option && <motion.span aria-hidden className="journal-range-pill" layoutId="scope-active" transition={reduce ? { duration: 0 } : spring} />}
              {hovered === option && scope !== option && <motion.span aria-hidden className="journal-range-ghost" layoutId="scope-hover" transition={reduce ? { duration: 0 } : spring} />}
              <span className="journal-range-label">{copy[option]}</span>
            </Button>)}
          </div>
        </LayoutGroup>
        {currentDay && <time dateTime={currentDay}>{formatDate(new Date(currentDay + 'T12:00:00'), entryOptions)}</time>}
      </div>}
      <div id={id + '-entries'}>
        {sorted.length > 0 ? <JournalLogRows key={currentDay ?? 'all'} entries={sorted} onView={onView}
          onRemove={entry => { remove(entry.id); setUndo(entry) }} />
          : entries.length > 0 ? <p className="journal-log-empty-day" role="status">{copy.emptyDay}</p>
            : <Empty title={t('Nhật ký còn trống')} detail={t('Chọn món trong máy tính khẩu phần rồi thêm vào nhật ký.')} />}
      </div>
      {undo && <div className="journal-undo">
        <span role="status">{t('Đã xóa “{name}”.', { name: undo.label })}</span>
        {restore && <Button variant="quiet" onClick={() => { restore(undo); setUndo(undefined) }}><Undo2 size={15} aria-hidden /> {t('Hoàn tác')}</Button>}
      </div>}
    </Card>
  </div>
}

function JournalLogRows({ entries, onView, onRemove }: Pick<JournalProps, 'entries' | 'onView'> & { onRemove: (entry: JournalEntry) => void }) {
  const { t, locale, formatNumber, formatDate } = useI18n()
  const copy = mealCopy[locale]
  const [visible, setVisible] = useState(8)

  return <>
    <ul className="journal-log-list">
      {entries.slice(0, visible).map(entry => {
        const date = formatDate(new Date(entry.date + 'T12:00:00'), entryOptions)
        const items = entry.items
        const EntryIcon = items ? Utensils : CalendarDays
        return <li key={entry.id} data-grouped={!!items || undefined}>
          <span className="journal-log-icon"><EntryIcon size={16} aria-hidden /></span>
          <div className="journal-log-name">
            {onView ? <Button variant="quiet" className="journal-meal-open"
              aria-label={entry.label + ' · ' + copy.open} title={copy.open} onClick={() => onView(entry)}>
              <strong>{entry.label}</strong><ArrowUpRight size={14} aria-hidden />
            </Button> : <strong>{entry.label}</strong>}
            <span>{formatNumber(entry.grams)} g <span aria-hidden>·</span> <time dateTime={entry.date}>{date}</time></span>
          </div>
          <Button variant="icon" aria-label={t('Xóa {name} ngày {date}', { name: entry.label, date })}
            onClick={() => onRemove(entry)}><Trash2 size={15} aria-hidden /></Button>
          {items && items.length > 1 && <details className="journal-meal-items">
            <summary><ChevronDown size={14} aria-hidden /> {copy.items} ({formatNumber(items.length)})</summary>
            <ul>{items.map((item, index) => <li key={index}>
              <span>{item.label}</span><span>{formatNumber(item.grams)} g</span>
            </li>)}</ul>
          </details>}
        </li>
      })}
    </ul>
    {entries.length > visible && <Button className="journal-more" onClick={() => setVisible(count => count + 8)}>{t('Hiện thêm bản ghi')}</Button>}
  </>
}
