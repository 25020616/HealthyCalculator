import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { animate, AnimatePresence, motion, LayoutGroup, useReducedMotion, type HTMLMotionProps, type Variants } from 'motion/react'
import { Check, ChevronDown, Minus, Plus, X } from 'lucide-react'
import { useI18n } from './i18n'

export const ease = [0.22, 1, 0.36, 1] as const
export const spring = { type: 'spring', stiffness: 460, damping: 32, mass: .85 } as const
export const rise: Variants = {
  hidden: { opacity: 0, y: 18, filter: 'blur(12px)' },
  visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: .43, ease } },
}
export const still: Variants = { hidden: { opacity: 1 }, visible: { opacity: 1 } }
export const cascade: Variants = { hidden: {}, visible: { transition: { staggerChildren: .045 } } }

export function RevealRow({ children, ...props }: HTMLMotionProps<'div'>) {
  const reduced = useReducedMotion()
  const [seen, setSeen] = useState(false)
  return <motion.div {...props} initial={reduced ? false : 'hidden'} animate={reduced || seen ? 'visible' : 'hidden'}
    whileInView="visible" viewport={{ once: true, amount: .18 }} onViewportEnter={() => setSeen(true)} onFocusCapture={() => setSeen(true)}
    variants={cascade}>{children}</motion.div>
}

export function Count({ value, format }: { value: number; format: (number: number) => string }) {
  const reduced = useReducedMotion()
  const element = useRef<HTMLSpanElement>(null)
  const previous = useRef(value * .78)
  useEffect(() => {
    const target = element.current
    if (!target) return
    if (reduced) {
      previous.current = value
      target.textContent = format(value)
      return
    }
    const delta = Math.abs(value - previous.current)
    const duration = delta <= 80 ? .26 : .58
    const animation = animate(previous.current, value, {
      duration,
      ease: 'easeOut',
      onUpdate: number => {
        previous.current = number
        target.textContent = format(number)
      },
    })
    return () => animation.stop()
  }, [format, reduced, value])
  return <><span ref={element} aria-hidden>{format(reduced ? value : previous.current)}</span><span className="sr-only">{format(value)}</span></>
}

type ButtonVariant = 'primary' | 'quiet' | 'icon' | 'secondary'
export function Button({ variant = 'secondary', className = '', ...props }: HTMLMotionProps<'button'> & { variant?: ButtonVariant }) {
  const reduced = useReducedMotion()
  return <motion.button type="button" whileTap={reduced ? undefined : { scale: .96 }}
    transition={spring} {...props} className={'button button-' + variant + ' ' + className} />
}

export function Card({ className = '', onPointerMove, ...props }: HTMLMotionProps<'div'>) {
  const reduced = useReducedMotion()
  function trackSpotlight(event: ReactPointerEvent<HTMLDivElement>) {
    onPointerMove?.(event)
    if (reduced || event.pointerType !== 'mouse') return
    const bounds = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--mx', (event.clientX - bounds.left) + 'px')
    event.currentTarget.style.setProperty('--my', (event.clientY - bounds.top) + 'px')
  }
  return <motion.div variants={reduced ? still : rise} onPointerMove={trackSpotlight} {...props} className={'bento ' + className} />
}

export function Empty({ title, detail }: { title: string; detail?: string }) {
  return <div className="empty"><strong>{title}</strong>{detail && <p>{detail}</p>}</div>
}

export function Tabs<T extends string>({ view, links, onNavigate }: {
  view: T
  links: readonly { id: T; label: string; icon: ReactNode }[]
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, id: T) => void
}) {
  const { t } = useI18n()
  const reduced = useReducedMotion()
  const id = useId()
  const [hovered, setHovered] = useState<T>()
  return <LayoutGroup id={id}><nav aria-label={t('Điều hướng chính')} className="main-nav" onPointerLeave={() => setHovered(undefined)}>
    {links.map(link => <motion.a key={link.id} href={'#/' + link.id} aria-current={view === link.id ? 'page' : undefined}
      onPointerEnter={event => { if (event.pointerType !== 'touch') setHovered(link.id) }}
      onFocus={() => setHovered(link.id)} onBlur={() => setHovered(undefined)}
      whileTap={reduced ? undefined : { scale: .96 }} onClick={event => onNavigate(event, link.id)}>
      {view === link.id && <motion.span className="nav-pill" layoutId="active" aria-hidden transition={reduced ? { duration: 0 } : spring} />}
      {view !== link.id && hovered === link.id && <motion.span className="nav-pill-ghost" layoutId="hover" aria-hidden transition={reduced ? { duration: 0 } : spring} />}
      {link.icon}<span>{link.label}</span>
    </motion.a>)}
  </nav></LayoutGroup>
}

export type SegmentedOption<T extends string> = { id: T; label: string }

export function SegmentedPill<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}: {
  options: readonly SegmentedOption<T>[]
  value?: T
  onChange: (next: T) => void
  ariaLabel: string
  className?: string
}) {
  const reduced = useReducedMotion()
  const id = useId()
  const [hovered, setHovered] = useState<T>()
  const pillTransition = reduced ? { duration: 0 } : spring
  return <LayoutGroup id={id}>
    <div className={'segmented-pill ' + className} role="group" aria-label={ariaLabel} onPointerLeave={() => setHovered(undefined)}>
      {options.map(option => {
        const active = value === option.id
        return <motion.button key={option.id} type="button" className="segmented-pill-option"
          aria-pressed={active}
          whileTap={reduced ? undefined : { scale: .96 }}
          transition={spring}
          onPointerEnter={event => { if (event.pointerType !== 'touch') setHovered(option.id) }}
          onFocus={() => setHovered(option.id)}
          onBlur={() => setHovered(undefined)}
          onClick={() => onChange(option.id)}>
          {active && <motion.span aria-hidden className="segmented-pill-active" layoutId={id + '-active'} transition={pillTransition} />}
          {hovered === option.id && !active && <motion.span aria-hidden className="segmented-pill-ghost" layoutId={id + '-hover'} transition={pillTransition} />}
          <span className="segmented-pill-label">{option.label}</span>
        </motion.button>
      })}
    </div>
  </LayoutGroup>
}

export type GlassSelectOption<T extends string> = {
  value: T
  label: string
  note?: string
  lang?: string
}

export function GlassSelect<T extends string>({
  id,
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
  align = 'start',
}: {
  id?: string
  options: readonly GlassSelectOption<T>[]
  value: T
  onChange: (next: T) => void
  ariaLabel?: string
  className?: string
  align?: 'start' | 'end'
}) {
  const reduced = useReducedMotion()
  const listId = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [highlighted, setHighlighted] = useState(0)
  const selectedIndex = Math.max(0, options.findIndex(option => option.value === value))
  const current = options[selectedIndex]

  useEffect(() => {
    if (!open) return
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [open])

  function toggle() {
    setOpen(prev => {
      const next = !prev
      if (next) setHighlighted(selectedIndex)
      return next
    })
  }

  function pick(nextValue: T) {
    onChange(nextValue)
    setOpen(false)
    requestAnimationFrame(() => trigger.current?.focus())
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        setHighlighted(selectedIndex)
        setOpen(true)
      }
      return
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setHighlighted(index => (index + 1) % options.length)
        break
      case 'ArrowUp':
        event.preventDefault()
        setHighlighted(index => (index - 1 + options.length) % options.length)
        break
      case 'Home':
        event.preventDefault()
        setHighlighted(0)
        break
      case 'End':
        event.preventDefault()
        setHighlighted(options.length - 1)
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        if (options[highlighted]) pick(options[highlighted].value)
        break
      case 'Escape':
        event.preventDefault()
        event.stopPropagation()
        setOpen(false)
        trigger.current?.focus()
        break
      case 'Tab':
        setOpen(false)
        break
    }
  }

  return <div ref={root} className={'glass-select ' + className} data-select-open={open || undefined} data-align={align} onKeyDown={handleKeyDown}>
    <motion.button id={id} ref={trigger} type="button" className="glass-select-trigger"
      role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
      aria-label={ariaLabel}
      whileTap={reduced ? undefined : { scale: .985 }} transition={spring}
      onClick={toggle}>
      <span className="glass-select-value" lang={current?.lang}>
        <span>{current?.label}</span>
        {current?.note && <small>{current.note}</small>}
      </span>
      <motion.span className="glass-select-chevron" aria-hidden animate={{ rotate: open ? 180 : 0 }} transition={reduced ? { duration: 0 } : { duration: .2, ease }}>
        <ChevronDown size={15} />
      </motion.span>
    </motion.button>
    <AnimatePresence>
      {open && (
        <motion.ul id={listId} role="listbox" aria-label={ariaLabel} className="glass-select-menu"
          initial={reduced ? false : { opacity: 0, y: -4, scale: .97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -4, scale: .97, transition: { duration: .14, ease: 'easeOut' } }}
          transition={reduced ? { duration: 0 } : { duration: .18, ease }}>
          {options.map((option, index) => {
            const active = option.value === value
            const focused = index === highlighted
            return <li key={option.value} role="option" aria-selected={active} lang={option.lang}
              data-active={focused || undefined}
              onPointerEnter={() => setHighlighted(index)}
              onClick={() => pick(option.value)}>
              <span>
                <strong>{option.label}</strong>
                {option.note && <small>{option.note}</small>}
              </span>
              {active && <Check size={15} aria-hidden />}
            </li>
          })}
        </motion.ul>
      )}
    </AnimatePresence>
  </div>
}

export function NumberStepper({
  id,
  value,
  onChange,
  min,
  max,
  step = 1,
  decimals = 0,
  unit,
  placeholder,
  required,
  inputMode = 'decimal',
  decreaseLabel,
  increaseLabel,
  className = '',
}: {
  id?: string
  value: string
  onChange: (next: string) => void
  min: number
  max: number
  step?: number
  decimals?: number
  unit?: string
  placeholder?: string
  required?: boolean
  inputMode?: 'numeric' | 'decimal'
  decreaseLabel: string
  increaseLabel: string
  className?: string
}) {
  const reduced = useReducedMotion()
  const parsed = Number(value.trim())
  const hasNumber = value.trim() !== '' && Number.isFinite(parsed)
  const fallback = Number(placeholder)
  const baseNumber = hasNumber ? parsed : Number.isFinite(fallback) ? fallback : min

  function nudge(direction: -1 | 1) {
    const raw = hasNumber ? parsed + direction * step : baseNumber
    const clamped = Math.min(max, Math.max(min, raw))
    const factor = 10 ** decimals
    const rounded = Math.round(clamped * factor) / factor
    onChange(String(rounded))
  }

  return <div className={'number-stepper ' + className}>
    <motion.button type="button" className="number-stepper-btn" aria-label={decreaseLabel}
      disabled={hasNumber && parsed <= min}
      whileTap={reduced ? undefined : { scale: .88 }} transition={spring}
      onClick={() => nudge(-1)}>
      <Minus size={14} aria-hidden />
    </motion.button>
    <div className="number-stepper-field">
      <input id={id} type="number" inputMode={inputMode} min={min} max={max} step="any"
        required={required} placeholder={placeholder} value={value}
        onChange={event => onChange(event.target.value)} />
      {unit && <span className="number-stepper-unit" aria-hidden>{unit}</span>}
    </div>
    <motion.button type="button" className="number-stepper-btn" aria-label={increaseLabel}
      disabled={hasNumber && parsed >= max}
      whileTap={reduced ? undefined : { scale: .88 }} transition={spring}
      onClick={() => nudge(1)}>
      <Plus size={14} aria-hidden />
    </motion.button>
  </div>
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useI18n()
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const panel = dialog.current
    if (!panel) return
    const trigger = document.activeElement
    panel.showModal()
    document.body.classList.add('dialog-open')
    return () => {
      panel.close()
      document.body.classList.remove('dialog-open')
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [])
  return createPortal(<dialog ref={dialog} aria-labelledby={id} className="dialog"
    onCancel={event => { event.preventDefault(); onClose() }} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <motion.div className="dialog-surface" initial={reduced ? false : { opacity: 0, y: 8, scale: .98, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }} transition={reduced ? { duration: 0 } : { ease, duration: .23 }}>
      <div className="dialog-header"><h2 id={id}>{title}</h2><Button variant="icon" onClick={onClose} aria-label={t('Đóng hộp thoại')}><X size={18} /></Button></div>
      {children}
    </motion.div>
  </dialog>, document.body)
}
