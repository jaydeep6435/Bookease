import { CalendarDays, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <Link
          aria-label="BookEase home"
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-800"
          to="/"
        >
          <CalendarDays aria-hidden="true" className="size-4 text-indigo-600" />
          BookEase
        </Link>
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          Made for a little more time for you <Heart aria-hidden="true" className="size-3.5 text-rose-500" />
        </p>
        <p className="text-xs text-slate-500">
          © {new Date().getFullYear()} BookEase
        </p>
      </div>
    </footer>
  )
}
