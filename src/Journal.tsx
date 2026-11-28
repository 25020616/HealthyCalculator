import { useId, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { CalendarDays, ChartNoAxesCombined, History, List, Trash2, Undo2 } from 'lucide-react'
import { LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { buildJournalSeries, type JournalEntry } from './journal-model'
import { format } from './model'
import { Button, Card, Empty, ease, spring } from './ui'
import './journal.css'

type JournalProps = {
  entries: readonly JournalEntry[]
  remove: (id: string) => void
  restore?: (entry: JournalEntry) => void
}

const ranges = [7, 30, 90] as const
type Range = (typeof ranges)[number]
const dayLabel = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' })
const fullLabel = new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' })
const dateText = (key: string) => key.split('-').reverse().join('/')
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

function JournalChart({ entries }: { entries: readonly JournalEntry[] }) {
  const [range, setRange] = useState<Range>(7)
  const [hoveredRange, setHoveredRange] = useState<Range>()
  const [active, setActive] = useState<number>()
  const reduce = useReducedMotion()
  const uid = useId().replaceAll(':', '')
  const series = buildJournalSeries(entries, range)
  const total = series.reduce((sum, point) => sum + point.count, 0)
  const step = Math.max(1, Math.ceil(Math.max(...series.map(point => point.count), 1) / 4))
  const maximum = step * 4
  const y = (count: number) => chartBottom - (chartBottom - chartTop) * count / maximum
  const points = series.map((point, index) => ({
    x: 3 + (plotWidth - 6) * index / (series.length - 1),
    y: y(point.count),
  }))
  const line = smoothLine(points)
  const area = line + ' L ' + (plotWidth - 3) + ' ' + chartBottom + ' L 3 ' + chartBottom + ' Z'
  const focused = active === undefined ? undefined : series[active]
  const marker = active === undefined ? undefined : points[active]
  const labelPositions = Array.from({ length: 5 }, (_, i) => Math.round((series.length - 1) * i / 4))
  const ticks = Array.from({ length: 5 }, (_, i) => (4 - i) * step)
  const indicator = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 460, damping: 36 }

  function pointAt(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width))
    setActive(Math.round(x * (series.length - 1)))
  }

  function moveSelection(event: KeyboardEvent<HTMLDivElement>) {
    const current = active ?? (series.length - 1)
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
    }
  }

  return <Card className="journal-panel journal-chart-panel card-inner">
    <div className="journal-head">
      <div>
        <p className="eyebrow">Lịch sử</p>
        <h2>Số phần ăn đã lưu</h2>
      </div>
      <LayoutGroup id={uid + '-range'}>
        <div className="journal-ranges" role="group" aria-label="Khoảng thời gian" onPointerLeave={() => setHoveredRange(undefined)}>
          {ranges.map(days => <Button key={days} variant="quiet" aria-pressed={range === days}
            onPointerEnter={event => { if (event.pointerType !== 'touch') setHoveredRange(days) }}
            onFocus={() => setHoveredRange(days)} onBlur={() => setHoveredRange(undefined)}
            onClick={() => { setRange(days); setActive(undefined) }}>
            {range === days && <motion.span aria-hidden className="journal-range-pill" layoutId="range-active" transition={reduce ? { duration: 0 } : spring} />}
            {hoveredRange === days && range !== days && <motion.span aria-hidden className="journal-range-ghost" layoutId="range-hover" transition={reduce ? { duration: 0 } : spring} />}
            <span className="journal-range-label">{days} ngày</span>
          </Button>)}
        </div>
      </LayoutGroup>
    </div>
    <div className="journal-overall" aria-live="polite">
      <strong>{format(total)}</strong> <span>phần ăn / {range} ngày</span>
    </div>
    <p className="journal-caption">Mỗi lần lưu được tính là một mục. Ngày chưa ghi có giá trị 0.</p>
    <div className="journal-chart">
      <div className="journal-y-axis" aria-hidden="true">
        {ticks.map(tick => <span key={tick} style={{ top: (y(tick) / plotHeight * 100) + '%' }}>{tick}</span>)}
      </div>
      <div className="journal-chart-main">
        <div className="journal-plot" role="group" tabIndex={0}
          aria-label={'Biểu đồ ' + range + ' ngày. Dùng phím mũi tên để xem số phần ăn từng ngày.'}
          onPointerMove={event => { if (event.pointerType !== 'touch') pointAt(event) }}
          onPointerDown={pointAt}
          onPointerLeave={event => { if (event.pointerType !== 'touch') setActive(undefined) }}
          onFocus={() => setActive(value => value ?? points.length - 1)}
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
            {total > 0 && <>
              <path clipPath={'url(#' + uid + '-clip)'} d={area} fill={'url(#' + uid + '-fill)'} />
              <motion.path key={line} d={line} className="journal-curve" vectorEffect="non-scaling-stroke"
                initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: reduce ? 0 : .7, ease }} />
            </>}
            {marker && <>
              <motion.line className="journal-crosshair" y1={chartTop} y2={chartBottom} initial={false}
                animate={{ x1: marker.x, x2: marker.x }} transition={indicator} vectorEffect="non-scaling-stroke" />
              <motion.circle className="journal-marker" r="4.3" initial={false}
                animate={{ cx: marker.x, cy: marker.y }} transition={indicator} vectorEffect="non-scaling-stroke" />
            </>}
          </svg>
          {total === 0 && <div className="journal-plot-empty"><ChartNoAxesCombined size={19} aria-hidden /><span>Chưa có bản ghi trong khoảng này</span></div>}
          {marker && focused && <motion.div className="journal-tooltip" role="status"
            initial={false} animate={{ left: Math.min(84, Math.max(16, marker.x / plotWidth * 100)) + '%' }}
            transition={indicator}>
            <span>{fullLabel.format(focused.date)}</span>
            <strong>{format(focused.count)} phần ăn đã lưu</strong>
          </motion.div>}
        </div>
        <div className="journal-x-axis" aria-hidden="true">{labelPositions.map(index =>
          <span key={series[index].key} style={{ left: (points[index].x / plotWidth * 100) + '%' }}>{dayLabel.format(series[index].date)}</span>)}</div>
      </div>
    </div>
    <details className="journal-chart-data">
      <summary><List size={15} aria-hidden /> Xem số liệu từng ngày</summary>
      <div className="journal-data-scroll" tabIndex={0} role="region" aria-label="Số liệu nhật ký theo ngày">
        <table>
          <thead><tr><th scope="col">Ngày</th><th scope="col">Phần ăn đã lưu</th></tr></thead>
          <tbody>{[...series].reverse().map(({ key, date, count }) => <tr key={key}>
            <td><time dateTime={key}>{fullLabel.format(date)}</time></td><td>{format(count)}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </details>
  </Card>
}

export function Journal({ entries, remove, restore }: JournalProps) {
  const [undo, setUndo] = useState<JournalEntry>()
  const [visible, setVisible] = useState(8)
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date))

  return <div className="journal-layout">
    <JournalChart entries={entries} />
    <Card className="journal-panel journal-log card-inner">
      <div className="journal-head">
        <div><p className="eyebrow">Nhật ký</p><h2>Các phần ăn đã lưu</h2></div>
        <span className="panel-icon"><History size={19} aria-hidden /></span>
      </div>
      {sorted.length === 0 ? <Empty title="Nhật ký còn trống" detail="Chọn món ở Chỉnh khẩu phần rồi thêm vào nhật ký." /> :
        <ul className="journal-log-list">
          {sorted.slice(0, visible).map(entry => <li key={entry.id}>
            <span className="journal-log-icon"><CalendarDays size={16} aria-hidden /></span>
            <div className="journal-log-name">
              <strong>{entry.label}</strong>
              <span>{format(entry.grams)} g <span aria-hidden>·</span> <time dateTime={entry.date}>{dateText(entry.date)}</time></span>
            </div>
            <Button variant="icon" aria-label={'Xóa ' + entry.label + ' ngày ' + dateText(entry.date)}
              onClick={() => { remove(entry.id); setUndo(entry) }}><Trash2 size={15} aria-hidden /></Button>
          </li>)}
        </ul>}
      {sorted.length > visible && <Button className="journal-more" onClick={() => setVisible(count => count + 8)}>Hiện thêm bản ghi</Button>}
      {undo && <div className="journal-undo">
        <span role="status">Đã xóa “{undo.label}”.</span>
        {restore && <Button variant="quiet" onClick={() => { restore(undo); setUndo(undefined) }}><Undo2 size={15} aria-hidden /> Hoàn tác</Button>}
      </div>}
    </Card>
  </div>
}
