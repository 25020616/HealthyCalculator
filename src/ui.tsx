import { useEffect, useId, useRef, useState, type ReactNode, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { animate, motion, LayoutGroup, useReducedMotion, type HTMLMotionProps, type Variants } from 'motion/react'
import { X } from 'lucide-react'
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
    const animation = animate(previous.current, value, {
      duration: .75,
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
export function Card({ className = '', ...props }: HTMLMotionProps<'div'>) {
  const reduced = useReducedMotion()
  return <motion.div variants={reduced ? still : rise} {...props} className={'bento ' + className} />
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
