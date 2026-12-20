import { LoaderCircle } from 'lucide-react'

export function Spinner({
  className = '',
  label = 'Loading',
  size = 'md',
}) {
  const sizeClasses = {
    sm: 'size-4',
    md: 'size-6',
    lg: 'size-9',
  }

  return (
    <span
      aria-label={label}
      className={`inline-flex items-center gap-2 text-sm font-medium text-slate-500 ${className}`}
      role="status"
    >
      <LoaderCircle
        aria-hidden="true"
        className={`${sizeClasses[size] ?? sizeClasses.md} animate-spin text-indigo-600`}
      />
      {label ? <span>{label}</span> : null}
    </span>
  )
}
