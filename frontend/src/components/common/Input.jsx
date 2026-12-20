import { useId } from 'react'

export function Input({
  as: Component = 'input',
  className = '',
  error,
  hint,
  icon: Icon,
  id,
  label,
  name,
  type = 'text',
  ...props
}) {
  const generatedId = useId()
  const inputId = id ?? name ?? generatedId
  const hintId = hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="grid gap-1.5">
      {label ? (
        <label
          className="text-sm font-semibold text-slate-700"
          htmlFor={inputId}
        >
          {label}
          {props.required ? (
            <span aria-hidden="true" className="ml-1 text-rose-600">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <div className="relative">
        {Icon ? (
          <Icon
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
          />
        ) : null}
        <Component
          className={`min-h-11 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${Icon ? 'pl-10' : ''} ${error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100' : 'border-slate-300'} ${className}`}
          id={inputId}
          name={name}
          type={Component === 'input' ? type : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...props}
        />
      </div>
      {hint ? (
        <p className="text-xs leading-5 text-slate-500" id={hintId}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="text-xs font-medium leading-5 text-rose-700" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  )
}
