import { Link } from 'react-router-dom'
import { Card } from '../components/common/Card.jsx'

export function NotFoundPage() {
  return (
    <main className="grid min-h-[65vh] place-items-center px-4 py-12">
      <Card className="w-full max-w-lg text-center" padding="lg">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-indigo-600">
          Page not found
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">
          This page isn't on the schedule
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          The link may be incorrect, or the page may have moved.
        </p>
        <Link
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          to="/"
        >
          Back to BookEase
        </Link>
      </Card>
    </main>
  )
}
