const variants = {
  neutral: 'bg-slate-100 text-slate-700 ring-slate-600/10',
  brand: 'bg-indigo-50 text-indigo-700 ring-indigo-600/10',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  warning: 'bg-amber-50 text-amber-800 ring-amber-600/15',
  danger: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  info: 'bg-sky-50 text-sky-700 ring-sky-600/15',
}

export function Badge({ children, className = '', variant = 'neutral' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${variants[variant] ?? variants.neutral} ${className}`}
    >
      {children}
    </span>
  )
}
