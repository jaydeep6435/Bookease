import { useState } from 'react'
import {
  CalendarDays,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { Button } from '../common/Button.jsx'

const defaultLinks = [
  { to: '/', label: 'Home' },
  { to: '/services', label: 'Explore services' },
]

export function Navbar({
  links = defaultLinks,
  menuOpen = false,
  onMenuToggle,
  onSignIn,
}) {
  const { isAuthenticated, logout, user } = useAuth()
  const [mobileLinksOpen, setMobileLinksOpen] = useState(false)
  const firstName = user?.name?.trim().split(/\s+/)[0]
  const initials = user?.name?.trim().charAt(0).toUpperCase()
  const hasSidebar = typeof onMenuToggle === 'function'

  const handleMenuToggle = () => {
    if (hasSidebar) {
      onMenuToggle()
    } else {
      setMobileLinksOpen((open) => !open)
    }
  }

  const closeMobileLinks = () => setMobileLinksOpen(false)

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.5rem] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Button
            aria-label={
              (hasSidebar ? menuOpen : mobileLinksOpen)
                ? 'Close navigation'
                : 'Open navigation'
            }
            aria-controls={hasSidebar ? 'bookease-sidebar' : 'bookease-mobile-navigation'}
            aria-expanded={hasSidebar ? menuOpen : mobileLinksOpen}
            className={`size-10 min-h-10 p-0 ${hasSidebar ? 'lg:hidden' : 'md:hidden'}`}
            onClick={handleMenuToggle}
            variant="ghost"
          >
            {(hasSidebar ? menuOpen : mobileLinksOpen) ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
          </Button>
          <Link
            aria-label="BookEase home"
            className="inline-flex items-center gap-2.5 rounded-lg"
            onClick={closeMobileLinks}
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
            <Link
              className="text-sm font-semibold text-slate-600 transition hover:text-indigo-700"
              key={link.to}
              onClick={closeMobileLinks}
              to={link.to}
            >
              {link.label}
            </Link>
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
          ) : (
            <>
              <Link
                className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-indigo-700 sm:inline-flex"
                to="/register"
              >
                Create account
              </Link>
              {onSignIn ? (
                <Button onClick={onSignIn} size="sm" variant="outline">
                  Sign in
                </Button>
              ) : (
                <Link
                  className="inline-flex min-h-9 items-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  to="/login"
                >
                  Sign in
                </Link>
              )}
            </>
          )}
        </div>
      </div>

      {!hasSidebar && mobileLinksOpen ? (
        <nav
          aria-label="Mobile navigation"
          className="grid gap-1 border-t border-slate-100 bg-white px-4 py-3 md:hidden"
          id="bookease-mobile-navigation"
        >
          {links.map((link) => (
            <Link
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
              key={link.to}
              onClick={closeMobileLinks}
              to={link.to}
            >
              {link.label}
            </Link>
          ))}
          {!isAuthenticated ? (
            <Link
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
              onClick={closeMobileLinks}
              to="/register"
            >
              Create an account
            </Link>
          ) : null}
        </nav>
      ) : null}
    </header>
  )
}
