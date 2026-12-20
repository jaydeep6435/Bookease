import {
  CalendarDays,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { Button } from '../common/Button.jsx'

export function Navbar({ menuOpen = false, onMenuToggle, onSignIn }) {
  const { isAuthenticated, logout, user } = useAuth()
  const firstName = user?.name?.trim().split(/\s+/)[0]
  const initials = user?.name?.trim().charAt(0).toUpperCase()

  const links = [
    { href: '#services', label: 'Explore services' },
    { href: '#appointments', label: 'My appointments' },
  ]

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.5rem] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          {onMenuToggle ? (
            <Button
              aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
              aria-controls="bookease-sidebar"
              aria-expanded={menuOpen}
              className="size-10 min-h-10 p-0 lg:hidden"
              onClick={onMenuToggle}
              variant="ghost"
            >
              <Menu aria-hidden="true" className="size-5" />
            </Button>
          ) : null}
          <Link
            aria-label="BookEase home"
            className="inline-flex items-center gap-2.5 rounded-lg"
            to="/"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
              <CalendarDays aria-hidden="true" className="size-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-slate-950">
              Book<span className="text-indigo-600">Ease</span>
            </span>
          </Link>
        </div>

        <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
          {links.map((link) => (
            <a
              className="text-sm font-semibold text-slate-600 transition hover:text-indigo-700"
              href={link.href}
              key={link.href}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          {isAuthenticated ? (
            <>
              <div className="hidden items-center gap-2.5 sm:flex">
                <span className="grid size-9 place-items-center rounded-full bg-indigo-50 text-sm font-bold text-indigo-700">
                  {initials || <ShieldCheck aria-hidden="true" className="size-4" />}
                </span>
                <div className="hidden leading-tight lg:block">
                  <p className="max-w-36 truncate text-sm font-semibold text-slate-800">
                    {firstName || 'Your account'}
                  </p>
                  <p className="text-xs capitalize text-slate-500">
                    {user?.role || 'customer'}
                  </p>
                </div>
              </div>
              <Button
                aria-label="Sign out"
                className="size-10 min-h-10 p-0 sm:size-auto sm:px-3"
                onClick={logout}
                variant="ghost"
              >
                <LogOut aria-hidden="true" className="size-4" />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            </>
          ) : onSignIn ? (
            <Button onClick={onSignIn} size="sm" variant="outline">
              Sign in
            </Button>
          ) : (
            <span className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 sm:inline-flex">
              <Sparkles aria-hidden="true" className="size-3.5 text-indigo-600" />
              Guest preview
            </span>
          )}
        </div>
      </div>
    </header>
  )
}
