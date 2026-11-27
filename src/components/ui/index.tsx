import { cloneElement, forwardRef, isValidElement, useEffect, useId, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Loader2, X } from 'lucide-react'
import { cn } from '@/lib/format'

// ---------- Button ----------
type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'soft'
type Size = 'sm' | 'md' | 'lg' | 'icon'

const variants: Record<Variant, string> = {
  primary: 'bg-teal-600 text-white hover:bg-teal-700 shadow-sm',
  secondary: 'bg-navy text-white hover:bg-navy-800 shadow-sm',
  outline: 'border border-navy-100 bg-white text-navy hover:bg-navy-50',
  ghost: 'text-navy-600 hover:bg-navy-50 hover:text-navy',
  danger: 'bg-white border border-red-200 text-red-700 hover:bg-red-50',
  soft: 'bg-mint text-teal-800 hover:bg-mint-200',
}
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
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
        'inline-flex items-center justify-center whitespace-nowrap rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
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

// ---------- Card ----------
export function Card({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-2xl border border-navy-100/70 bg-white shadow-card', className)} {...p} />
}
export function CardHeader({ className, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1 p-5 pb-3', className)} {...p} />
}
export function CardTitle({ className, ...p }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('text-base font-semibold text-navy', className)} {...p} />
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
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium leading-5', tones[tone], className)}>
      {icon}
      {children}
    </span>
  )
}

// ---------- Form controls ----------
const fieldBase =
  'w-full rounded-lg border border-navy-100 bg-white px-3 text-sm text-navy placeholder:text-navy-300 transition-colors focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-100 disabled:bg-navy-50'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cn(fieldBase, 'h-10', className)} {...p} />
})
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} className={cn(fieldBase, 'min-h-[96px] py-2 leading-relaxed', className)} {...p} />
})
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...p }, ref) {
  return (
    <select ref={ref} className={cn(fieldBase, 'h-10 appearance-none bg-[length:16px] bg-[right_10px_center] bg-no-repeat pr-9', className)}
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
  const color = tone === 'amber' ? 'bg-amber-400' : tone === 'navy' ? 'bg-navy' : 'bg-teal-500'
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-navy-50', className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn('h-full rounded-full transition-all duration-500', color)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}

export function ScoreRing({ value, size = 56 }: { value: number; size?: number }) {
  const r = (size - 6) / 2
  const c = 2 * Math.PI * r
  const color = value >= 70 ? '#0F766E' : value >= 45 ? '#D97706' : '#94A2BD'
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-label={`Dopasowanie ${value} na 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#E1E6EF" strokeWidth="5" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-navy">{value}</span>
    </div>
  )
}

// ---------- Modal ----------
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-0 sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className={cn('max-h-[90vh] w-full overflow-hidden rounded-t-2xl bg-white shadow-pop sm:rounded-2xl', wide ? 'sm:max-w-4xl' : 'sm:max-w-lg')} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-navy-100 px-5 py-4">
          <h2 className="text-base font-semibold text-navy">{title}</h2>
          <button onClick={onClose} className="rounded-md p-1 text-navy-400 hover:bg-navy-50 hover:text-navy" aria-label="Zamknij"><X className="h-5 w-5" /></button>
        </div>
        <div className="max-h-[65vh] overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-navy-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

// ---------- Misc ----------
export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-navy-200 bg-white/60 px-6 py-10 text-center">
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
        <h1 className="text-2xl font-semibold tracking-tight text-navy md:text-[28px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-navy-500 md:text-[15px]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
