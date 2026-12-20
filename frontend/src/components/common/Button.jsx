import { LoaderCircle } from 'lucide-react'

const variants = {
  primary:
    'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 focus-visible:outline-indigo-600',
  secondary:
    'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 focus-visible:outline-indigo-600',
  outline:
    'border border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-indigo-600',
  ghost:
    'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-indigo-600',
  danger:
    'bg-rose-600 text-white shadow-sm hover:bg-rose-700 focus-visible:outline-rose-600',
}

const sizes = {
  sm: 'min-h-9 gap-2 rounded-lg px-3 text-sm',
  md: 'min-h-11 gap-2 rounded-xl px-4 text-sm',
  lg: 'min-h-12 gap-2.5 rounded-xl px-5 text-base',
}

export function Button({
  children,
  className = '',
  disabled = false,
  isLoading = false,
  loadingLabel,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  size = 'md',
  type = 'button',
  variant = 'primary',
  ...props
}) {
  const isDisabled = disabled || isLoading

  return (
    <button
      className={`inline-flex items-center justify-center font-semibold transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-55 ${variants[variant] ?? variants.primary} ${sizes[size] ?? sizes.md} ${className}`}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      {...props}
    >
      {isLoading ? (
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
      ) : LeftIcon ? (
        <LeftIcon aria-hidden="true" className="size-4 shrink-0" />
      ) : null}
      <span>{isLoading ? loadingLabel ?? children : children}</span>
      {!isLoading && RightIcon ? (
        <RightIcon aria-hidden="true" className="size-4 shrink-0" />
      ) : null}
    </button>
  )
}
