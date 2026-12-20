import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Footer } from '../components/layout/Footer.jsx'
import { Navbar } from '../components/layout/Navbar.jsx'
import { Sidebar } from '../components/layout/Sidebar.jsx'

const headerLinks = [
  { to: '/', label: 'Home' },
  { to: '/services', label: 'Services' },
]

export function WorkspaceLayout({ items }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a className="sr-only focus:not-sr-only" href="#main-content">
        Skip to content
      </a>
      <Navbar
        links={headerLinks}
        menuOpen={sidebarOpen}
        onMenuToggle={() => setSidebarOpen((open) => !open)}
      />
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-5 px-4 sm:px-6 lg:gap-8 lg:px-8">
        <Sidebar
          isOpen={sidebarOpen}
          items={items}
          onClose={() => setSidebarOpen(false)}
        />
        <main className="min-w-0 flex-1 pb-10 pt-5 sm:pt-8" id="main-content">
          <Outlet />
        </main>
      </div>
      <div className="mt-auto">
        <Footer />
      </div>
    </div>
  )
}
