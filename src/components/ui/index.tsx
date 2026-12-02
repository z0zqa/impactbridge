import { tr } from '@/lib/edition'
import { cloneElement, forwardRef, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Loader2, X } from 'lucide-react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/format'
import { project, rubberband, spring, velocityTracker } from '@/lib/spring'

// ---------- Button ----------
type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'soft'
type Size = 'sm' | 'md' | 'lg' | 'icon'

const variants: Record<Variant, string> = {
  primary: 'bg-[#0A1F44] text-white hover:bg-[#12306B] dark:bg-[#2F6BFF] dark:hover:bg-[#4A7DFF]',
  secondary: 'bg-[#1E4DB7] text-white hover:bg-[#2F6BFF]',
  outline: 'border border-navy/15 bg-white/70 text-navy hover:border-navy/30 hover:bg-white dark:border-white/20 dark:bg-white/5 dark:hover:bg-white/10',
  ghost: 'text-navy-600 hover:bg-navy-50 hover:text-navy',
  danger: 'bg-surface border border-red-200 text-red-700 hover:bg-red-50',
  soft: 'bg-mint text-teal-700 hover:bg-mint-200',
}
const sizes: Record<Size, string> = {
  sm: 'h-9 px-4 text-sm gap-1.5',
  md: 'h-11 px-5 text-[0.9375rem] gap-2',
  lg: 'h-14 px-7 text-[0.9375rem] gap-2',
  icon: 'h-9 w-9 justify-center',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', loading, children, disabled, ...props }, ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        'pressable inline-flex items-center justify-center whitespace-nowrap rounded-full font-display font-medium tracking-[-0.01em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
        variants[variant], sizes[size], className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  )
})

/** Przycisk-pigułka z doczepionym kółkiem ze strzałką (główne wezwanie do działania). */
export const ArrowButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'navy' | 'white' }>(function ArrowButton({ className, children, tone = 'navy', ...p }, ref) {
  const pill = tone === 'navy' ? 'bg-[#0A1F44] text-white dark:bg-[#2F6BFF]' : 'bg-white text-[#0A1F44]'
  const dot = tone === 'navy' ? 'bg-[#0A1F44] text-white ring-[#F3F7FE] dark:bg-[#2F6BFF] dark:ring-[#0C1A3A]' : 'bg-white text-[#0A1F44] ring-[#0A1F44]'
  return (
    <button ref={ref} className={cn('pressable group inline-flex items-center font-display text-[0.9375rem] font-medium tracking-[-0.01em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF] focus-visible:ring-offset-2 disabled:opacity-50', className)} {...p}>
      <span className={cn('inline-flex h-12 items-center rounded-full pl-6 pr-8', pill)}>{children}</span>
      <span className={cn('-ml-4 grid h-12 w-12 shrink-0 place-items-center rounded-full ring-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none', dot)} aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>
      </span>
    </button>
  )
})

// ---------- Card ----------
export function Card({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('ib-card rounded-[1.75rem]', className)} {...p} />
}
export function CardHeader({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1 p-5 pb-3', className)} {...p} />
}
export function CardTitle({ className, ...p }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('text-[1.0625rem] font-medium text-navy', className)} {...p} />
}
export function CardDescription({ className, ...p }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-sm text-navy-500', className)} {...p} />
}
export function CardContent({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5 pt-2', className)} {...p} />
}

// ---------- Badge ----------
type Tone = 'neutral' | 'teal' | 'mint' | 'amber' | 'red' | 'navy' | 'sand' | 'blue' | 'violet'
const tones: Record<Tone, string> = {
  neutral: 'bg-navy-50 text-navy-600 border-navy-100',
  teal: 'bg-teal-50 text-teal-700 border-teal-200',
  mint: 'bg-mint text-teal-800 border-mint-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  navy: 'bg-navy text-white border-navy',
  sand: 'bg-sand text-navy-700 border-sand-200',
  blue: 'bg-sky-50 text-sky-800 border-sky-200',
  violet: 'bg-violet-50 text-violet-800 border-violet-200',
}
export function Badge({ tone = 'neutral', className, children, icon }: { tone?: Tone; className?: string; children: ReactNode; icon?: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5', tones[tone], className)}>
      {icon}
      {children}
    </span>
  )
}

// ---------- Form controls ----------
const fieldBase =
  'w-full rounded-2xl border border-transparent bg-navy-50 px-4 text-sm text-navy placeholder:text-navy-400 transition-colors hover:bg-navy-100/70 focus:border-teal-500 focus:bg-surface focus:outline-none focus:ring-4 focus:ring-teal-100 disabled:opacity-60 dark:bg-white/5'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cn(fieldBase, 'h-12 rounded-full px-5', className)} {...p} />
})
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} className={cn(fieldBase, 'min-h-[96px] py-2 leading-relaxed', className)} {...p} />
})
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...p }, ref) {
  return (
    <select ref={ref} className={cn(fieldBase, 'h-12 appearance-none rounded-full bg-[length:16px] bg-[right_16px_center] bg-no-repeat pl-5 pr-11', className)}
      style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2364759A' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}
      {...p}>
      {children}
    </select>
  )
})

export function Field({ label, hint, required, children, htmlFor, className }: { label: string; hint?: string; required?: boolean; children: ReactNode; htmlFor?: string; className?: string }) {
  const autoId = useId()
  // Powiąż etykietę z kontrolką (dostępność + czytniki ekranu).
  const child = isValidElement<{ id?: string }>(children) ? children : null
  const id = htmlFor ?? child?.props.id ?? autoId
  const control = child && !child.props.id ? cloneElement(child, { id }) : children
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium text-navy">
        {label}
        {required && <span className="ml-0.5 text-teal-600">*</span>}
      </label>
      {control}
      {hint && <p className="text-xs text-navy-400">{hint}</p>}
    </div>
  )
}

// ---------- Progress ----------
export function Progress({ value, className, tone = 'teal' }: { value: number; className?: string; tone?: 'teal' | 'amber' | 'navy' }) {
  const color = tone === 'amber' ? 'bg-amber-400' : tone === 'navy' ? 'bg-navy' : 'bg-navy dark:bg-teal-400'
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-navy-100/70', className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn('h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none', color)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}

export function ScoreRing({ value, size = 56 }: { value: number; size?: number }) {
  const r = (size - 6) / 2
  const c = 2 * Math.PI * r
  const color = value >= 70 ? 'rgb(var(--teal-600))' : value >= 45 ? 'rgb(var(--amber-600))' : 'rgb(var(--navy-300))'
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-label={tr(`Dopasowanie ${value} na 100`, `Fit ${value} out of 100`)}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgb(var(--navy-100))" strokeWidth="3" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      </svg>
      <span className="ib-num absolute inset-0 flex items-center justify-center text-base text-navy">{value}</span>
    </div>
  )
}

// ---------- Ruch: obecność ze sprężyną + przeciąganie do zamknięcia ----------
type Apply = (value: number, hidden: number) => void

/**
 * Montuje element na czas animacji wejścia/wyjścia. Wartość 0 = widoczny, `hidden` = schowany.
 * Wejście i wyjście tą samą drogą; każda animacja startuje z bieżącej wartości i może być przerwana.
 */
export function useSpringPresence(open: boolean, measure: () => number, apply: Apply, response = 0.35) {
  const [mounted, setMounted] = useState(open)
  const value = useRef<number | null>(null)
  const vel = useRef(0)
  const stop = useRef<() => void>(() => {})
  const fns = useRef({ measure, apply }); fns.current = { measure, apply }
  const animate = useCallback((to: number, done?: () => void, velocity = vel.current) => {
    stop.current()
    const h = fns.current.measure()
    if (value.current == null) value.current = h
    stop.current = spring({ from: value.current, to, velocity, response, damping: 1, onUpdate: (x, s) => { value.current = x; vel.current = s; fns.current.apply(x, h) }, onComplete: () => { vel.current = 0; done?.() } })
  }, [response])
  useEffect(() => { if (open) setMounted(true) }, [open])
  useLayoutEffect(() => {
    if (!mounted) return
    if (open) {
      if (value.current == null) { value.current = fns.current.measure(); fns.current.apply(value.current, value.current) }
      animate(0)
    } else animate(fns.current.measure(), () => { setMounted(false); value.current = null })
  }, [open, mounted, animate])
  useEffect(() => () => stop.current(), [])
  return { mounted, value, vel, animate, stop }
}

/** Przeciąganie 1:1 z progiem ~6 px, gumową granicą, rzutem pędu i przekazaniem prędkości sprężynie. */
export function useDragToDismiss(p: ReturnType<typeof useSpringPresence>, opts: { axis: 'x' | 'y'; sign: 1 | -1; measure: () => number; apply: Apply; onClose: () => void; enabled?: () => boolean }) {
  const st = useRef<{ start: number; base: number; dragging: boolean; id: number } | null>(null)
  const tracker = useRef(velocityTracker())
  const coord = (e: React.PointerEvent) => (opts.axis === 'y' ? e.clientY : e.clientX)
  return {
    onPointerDown(e: React.PointerEvent) {
      if ((opts.enabled && !opts.enabled()) || e.button !== 0) return
      st.current = { start: coord(e), base: p.value.current ?? 0, dragging: false, id: e.pointerId }
      tracker.current.reset()
    },
    onPointerMove(e: React.PointerEvent) {
      const s = st.current
      if (!s || e.pointerId !== s.id) return
      const delta = (coord(e) - s.start) * opts.sign
      if (!s.dragging) {
        if (Math.abs(delta) < 6) return
        s.dragging = true; p.stop.current(); s.base = p.value.current ?? 0; s.start = coord(e)
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        return
      }
      const h = opts.measure()
      let x = s.base + delta
      if (x < 0) x = rubberband(x, h)
      p.value.current = x
      opts.apply(x, h)
      tracker.current.push(x)
    },
    onPointerUp(e: React.PointerEvent) {
      const s = st.current; st.current = null
      if (!s?.dragging) return
      ;(e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId)
      const v = tracker.current.velocity()
      const x = p.value.current ?? 0
      if (x + project(v) > opts.measure() * 0.4) { p.vel.current = v; opts.onClose() } else p.animate(0, undefined, v)
    },
    onPointerCancel() { if (st.current?.dragging) p.animate(0); st.current = null },
  }
}

/** Pułapka fokusu w oknie dialogowym + przywrócenie fokusu i blokada przewijania tła. */
export function useDialogFocus(active: boolean, ref: React.RefObject<HTMLElement>, onClose: () => void) {
  const close = useRef(onClose); close.current = onClose
  useEffect(() => {
    if (!active) return
    const prev = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const sel = 'a[href],button:not([disabled]),textarea,input:not([disabled]),select,[tabindex]:not([tabindex="-1"])'
    requestAnimationFrame(() => { const el = ref.current; if (el && !el.contains(document.activeElement)) ((el.querySelector('[data-autofocus]') as HTMLElement | null) ?? (el.querySelector(sel) as HTMLElement | null) ?? el).focus({ preventScroll: true }) })
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); close.current(); return }
      if (e.key !== 'Tab' || !ref.current) return
      const items = [...ref.current.querySelectorAll<HTMLElement>(sel)].filter((x) => x.offsetParent !== null)
      if (!items.length) return
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', h, true)
    return () => { document.removeEventListener('keydown', h, true); document.body.style.overflow = overflow; prev?.focus?.({ preventScroll: true }) }
  }, [active, ref])
}

const isDesktop = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 640px)').matches

// ---------- Modal ----------
/**
 * Na telefonie: arkusz od dołu – wjeżdża i zjeżdża tą samą drogą, można go zsunąć palcem (z pędem).
 * Na komputerze: okno środkowe pojawia się lekkim powiększeniem z przenikaniem.
 * Animacje sprężynowe bez odbicia; przy „ogranicz ruch” – natychmiast.
 */
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const panel = useRef<HTMLDivElement>(null)
  const scrim = useRef<HTMLDivElement>(null)
  const desktop = useRef(isDesktop())
  const measure = () => (desktop.current ? 100 : panel.current?.offsetHeight || 600)
  const apply: Apply = (x, h) => {
    const el = panel.current, sc = scrim.current
    if (!el || !sc) return
    const p = Math.max(0, x / h)
    if (desktop.current) { el.style.transform = `translateY(${p * 10}px) scale(${1 - 0.03 * p})`; el.style.opacity = String(1 - p) }
    else el.style.transform = `translateY(${x}px)`
    sc.style.opacity = String(Math.min(1, Math.max(0, 1 - p)))
  }
  if (open) desktop.current = isDesktop()
  const presence = useSpringPresence(open, measure, apply, desktop.current ? 0.3 : 0.35)
  const drag = useDragToDismiss(presence, { axis: 'y', sign: 1, measure, apply, onClose, enabled: () => !desktop.current })
  useDialogFocus(presence.mounted && open, panel, onClose)
  if (!presence.mounted) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="presentation">
      <div ref={scrim} className="absolute inset-0 bg-navy-900/40 dark:bg-black/60" style={{ opacity: 0 }} onClick={onClose} aria-hidden="true" />
      <div ref={panel} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
        className={cn('relative max-h-[90vh] w-full overflow-hidden rounded-t-3xl bg-surface shadow-pop outline-none will-change-transform sm:rounded-3xl', wide ? 'sm:max-w-4xl' : 'sm:max-w-lg')}
        style={{ transform: desktop.current ? undefined : 'translateY(100%)', opacity: desktop.current ? 0 : undefined }}>
        <div className="touch-none sm:touch-auto" {...drag}>
          <div className="flex justify-center pt-2 sm:hidden" aria-hidden="true"><span className="h-1.5 w-10 rounded-full bg-navy-200" /></div>
          <div className="flex items-center justify-between border-b border-navy-100 px-5 py-3.5 sm:py-4">
            <h2 className="text-base font-semibold text-navy">{title}</h2>
            <button onClick={onClose} className="pressable rounded-md p-1 text-navy-400 hover:bg-navy-50 hover:text-navy" aria-label={tr('Zamknij', 'Close')}><X className="h-5 w-5" /></button>
          </div>
        </div>
        <div className="max-h-[65vh] overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-navy-100 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

// ---------- Misc ----------
export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-navy-200 bg-surface/60 px-6 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-mint text-teal-700">{icon}</div>
      <div>
        <p className="font-semibold text-navy">{title}</p>
        <p className="mt-1 max-w-md text-sm text-navy-500">{text}</p>
      </div>
      {action}
    </div>
  )
}

export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-2">{eyebrow}</div>}
        <h1 className="text-display font-semibold text-navy">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-navy-500 md:text-[0.9375rem]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
