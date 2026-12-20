import {
  AlertCircle,
  CheckCircle2,
  Info,
  TriangleAlert,
  X,
} from 'lucide-react'
import { Button } from './Button.jsx'

const variants = {
  danger: {
    classes: 'border-rose-200 bg-rose-50 text-rose-900',
    icon: AlertCircle,
    role: 'alert',
  },
  info: {
    classes: 'border-sky-200 bg-sky-50 text-sky-900',
    icon: Info,
    role: 'status',
  },
  success: {
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    icon: CheckCircle2,
    role: 'status',
  },
  warning: {
    classes: 'border-amber-200 bg-amber-50 text-amber-950',
    icon: TriangleAlert,
    role: 'status',
  },
}

export function Alert({
  children,
  className = '',
  onDismiss,
  title,
  variant = 'info',
}) {
  const config = variants[variant] ?? variants.info
  const Icon = config.icon

  return (
    <div
      className={`flex gap-3 rounded-xl border px-4 py-3.5 ${config.classes} ${className}`}
      role={config.role}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1 text-sm leading-6">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className={title ? 'mt-0.5' : ''}>{children}</div>
      </div>
      {onDismiss ? (
        <Button
          aria-label="Dismiss message"
          className="-mr-2 -mt-2 size-9 min-h-9 shrink-0 p-0"
          onClick={onDismiss}
          variant="ghost"
        >
          <X aria-hidden="true" className="size-4" />
        </Button>
      ) : null}
    </div>
  )
}
