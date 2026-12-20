import { useState } from 'react'
import {
  ArrowRight,
  CalendarCheck2,
  Clock3,
  HeartHandshake,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { BookingModal, ServiceCard } from '../components/booking/index.js'
import {
  Alert,
  Button,
  Card,
  PageHeader,
  Spinner,
} from '../components/common/index.js'
import { useServices } from '../hooks/useServices.js'

export function HomePage() {
  const { services, isLoading, error, refresh } = useServices()
  const [selectedService, setSelectedService] = useState(null)
  const [notice, setNotice] = useState('')

  const handleBooked = () => {
    setNotice('Your appointment has been booked successfully.')
    setSelectedService(null)
  }

  return (
    <div className="space-y-12 sm:space-y-16">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 px-6 py-10 text-white shadow-xl shadow-indigo-950/10 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
        <div className="absolute -right-20 -top-32 -z-10 size-80 rounded-full border-[48px] border-white/[0.07]" />
        <div className="absolute -bottom-36 right-28 -z-10 size-64 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-indigo-50">
            <Sparkles aria-hidden="true" className="size-4" />
            A calmer way to book
          </span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Make time for what matters.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-indigo-100 sm:text-lg sm:leading-8">
            Find a service, choose a time that works, and leave the scheduling
            details to us. Book appointments with clarity and confidence.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              to="/services"
            >
              Explore services
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/30 bg-white/5 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              to="/register"
            >
              Create an account
            </Link>
          </div>
        </div>
      </section>

      {notice ? (
        <Alert onDismiss={() => setNotice('')} variant="success">
          {notice}
        </Alert>
      ) : null}

      <section aria-label="Why book with BookEase" className="grid gap-4 md:grid-cols-3">
        {[
          {
            icon: CalendarCheck2,
            title: 'Simple scheduling',
            detail: 'Find an available time and book in just a few steps.',
          },
          {
            icon: Clock3,
            title: 'Clear availability',
            detail: 'See the times offered before you confirm your booking.',
          },
          {
            icon: HeartHandshake,
            title: 'Your plans, together',
            detail: 'Keep upcoming appointments organized in one place.',
          },
        ].map(({ icon: Icon, title, detail }) => (
          <Card className="flex items-start gap-4" key={title}>
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h2 className="font-bold text-slate-900">{title}</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">{detail}</p>
            </div>
          </Card>
        ))}
      </section>

      <section aria-label="Featured services">
        <PageHeader
          as="h2"
          actions={
            <Link
              className="inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              to="/services"
            >
              View all services
            </Link>
          }
          description="Start with a service that fits your needs. You can review details and availability before booking."
          eyebrow="Explore BookEase"
          title="Find your next appointment"
        />
        {error ? (
          <div className="grid justify-items-start gap-3">
            <Alert title="We couldn't load services" variant="danger">
              {error.message}
            </Alert>
            <Button onClick={() => refresh()} size="sm">
              Try again
            </Button>
          </div>
        ) : isLoading ? (
          <Card className="grid min-h-52 place-items-center">
            <Spinner label="Loading available services" />
          </Card>
        ) : services.length === 0 ? (
          <Card className="grid min-h-52 place-items-center text-center">
            <div>
              <h3 className="font-bold text-slate-900">No services available yet</h3>
              <p className="mt-1 text-sm text-slate-600">
                Please check back soon.
              </p>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {services.slice(0, 3).map((service) => (
              <ServiceCard
                detailsTo={`/services/${service._id}`}
                key={service._id}
                onBook={setSelectedService}
                service={service}
              />
            ))}
          </div>
        )}
      </section>

      {selectedService ? (
        <BookingModal
          key={selectedService._id}
          onBooked={handleBooked}
          onClose={() => setSelectedService(null)}
          service={selectedService}
        />
      ) : null}
    </div>
  )
}
