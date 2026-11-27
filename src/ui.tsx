import { useEffect, useId, useRef, type ReactNode, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { motion, LayoutGroup, useReducedMotion, type HTMLMotionProps, type Variants } from 'motion/react'
import { X } from 'lucide-react'

export const ease = [0.22, 1, 0.36, 1] as const
export const spring = { type: 'spring', stiffness: 460, damping: 32, mass: .85 } as const
export const rise: Variants = {
  hidden: { opacity: 0, y: 12, filter: 'blur(6px)' },
  visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: .36, ease } },
}
export const still: Variants = { hidden: { opacity: 1 }, visible: { opacity: 1 } }
export const cascade: Variants = { hidden: {}, visible: { transition: { staggerChildren: .045 } } }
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
  const reduced = useReducedMotion()
  const id = useId()
  return <LayoutGroup id={id}><nav aria-label="Điều hướng chính" className="main-nav">
    {links.map(link => <motion.a key={link.id} href={'#/' + link.id} aria-current={view === link.id ? 'page' : undefined}
      whileTap={reduced ? undefined : { scale: .96 }} onClick={event => onNavigate(event, link.id)}>
      {view === link.id && <motion.span className="nav-pill" layoutId="active" aria-hidden transition={reduced ? { duration: 0 } : spring} />}
      {link.icon}<span>{link.label}</span>
    </motion.a>)}
  </nav></LayoutGroup>
}
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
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
    <motion.div className="dialog-surface" initial={reduced ? false : { opacity: 0, y: 8, scale: .98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }} transition={reduced ? { duration: 0 } : { ease, duration: .23 }}>
      <div className="dialog-header"><h2 id={id}>{title}</h2><Button variant="icon" onClick={onClose} aria-label="Đóng hộp thoại"><X size={18} /></Button></div>
      {children}
    </motion.div>
  </dialog>, document.body)
}
