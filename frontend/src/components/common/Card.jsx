const paddingClasses = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
}

export function Card({
  as: Component = 'div',
  children,
  className = '',
  interactive = false,
  padding = 'md',
  ...props
}) {
  return (
    <Component
      className={`rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.03] ${interactive ? 'transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-950/[0.06]' : ''} ${paddingClasses[padding] ?? paddingClasses.md} ${className}`}
      {...props}
    >
      {children}
    </Component>
  )
}
