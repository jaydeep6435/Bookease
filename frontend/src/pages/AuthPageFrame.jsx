import { CalendarDays } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '../components/common/Card.jsx'

export function AuthPageFrame({
  children,
  footer,
  subtitle,
  title,
}) {
  return (
    <section className="mx-auto max-w-md">
      <Link
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-700"
        to="/"
      >
        <CalendarDays aria-hidden="true" className="size-4 text-indigo-600" />
        BookEase
      </Link>
      <Card className="shadow-md" padding="lg">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{subtitle}</p>
        <div className="mt-6">{children}</div>
        <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
          {footer}
        </div>
      </Card>
    </section>
  )
}
