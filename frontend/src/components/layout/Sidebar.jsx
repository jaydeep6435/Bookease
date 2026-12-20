import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { Button } from '../common/Button.jsx'

const defaultItems = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/services', label: 'Explore services' },
  { to: '/appointments', label: 'Appointments' },
]

function NavigationItems({ items, onNavigate }) {
  return (
    <nav aria-label="Sidebar navigation" className="grid gap-1">
      {items.map(({ href, to, end, icon: Icon, label }) => (
        to ? (
          <NavLink
            className={({ isActive }) =>
              `group flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition focus-visible:outline-indigo-600 ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
              }`
            }
            end={end}
            key={to}
            onClick={onNavigate}
            to={to}
          >
            {Icon ? (
              <Icon
                aria-hidden="true"
                className="size-[18px] shrink-0 text-slate-400 transition group-hover:text-indigo-600"
              />
            ) : null}
            {label}
          </NavLink>
        ) : (
          <a
            className="group flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-indigo-600"
            href={href}
            key={href}
            onClick={onNavigate}
          >
            {Icon ? (
              <Icon
                aria-hidden="true"
                className="size-[18px] shrink-0 text-slate-400 transition group-hover:text-indigo-600"
              />
            ) : null}
            {label}
          </a>
        )
      ))}
    </nav>
  )
}

export function Sidebar({
  isOpen = false,
  items = defaultItems,
  onClose,
}) {
  const drawerRef = useRef(null)

  useEffect(() => {
    if (!isOpen) {
      return undefined
    }

    const previousFocus = document.activeElement
    const focusableSelector =
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    drawerRef.current?.querySelector(focusableSelector)?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.()
        return
      }

      if (event.key !== 'Tab' || !drawerRef.current) {
        return
      }

      const focusable = [
        ...drawerRef.current.querySelectorAll(focusableSelector),
      ]
      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (!first || !last) {
        event.preventDefault()
        return
      }

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus()
      }
    }
  }, [isOpen, onClose])

  return (
    <>
      <aside className="sticky top-[5.5rem] hidden h-[calc(100vh-6.5rem)] w-60 shrink-0 flex-col justify-between pb-6 pt-5 lg:flex">
        <div>
          <p className="mb-3 px-3.5 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Workspace
          </p>
          <NavigationItems items={items} />
        </div>
        <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4">
          <p className="text-sm font-bold text-slate-900">Make room for you</p>
          <p className="mt-1.5 text-xs leading-5 text-slate-600">
            Find a time that fits your day and book in just a few clicks.
          </p>
        </div>
      </aside>

      {isOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close navigation"
            className="absolute inset-0 size-full cursor-default bg-slate-950/40"
            onClick={onClose}
            tabIndex={-1}
            type="button"
          />
          <aside
            aria-label="Mobile navigation"
            aria-modal="true"
            className="relative flex h-full w-[min(19rem,85vw)] flex-col bg-white p-5 shadow-2xl"
            id="bookease-sidebar"
            ref={drawerRef}
            role="dialog"
            tabIndex={-1}
          >
            <div className="mb-8 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
                Workspace
              </p>
              <Button
                aria-label="Close navigation"
                className="size-9 min-h-9 p-0"
                onClick={onClose}
                variant="ghost"
              >
                <X aria-hidden="true" className="size-4" />
              </Button>
            </div>
            <NavigationItems items={items} onNavigate={onClose} />
            <div className="mt-auto rounded-2xl bg-indigo-50 p-4">
              <p className="text-sm font-bold text-slate-900">Make room for you</p>
              <p className="mt-1.5 text-xs leading-5 text-slate-600">
                Find a time that fits your day and book in just a few clicks.
              </p>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  )
}
