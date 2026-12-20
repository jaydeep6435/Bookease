import { useCallback, useState } from 'react'
import {
  ArrowDownRight,
  CalendarCheck2,
  CalendarClock,
  Compass,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { useAppointments } from './hooks/useAppointments.js'
import { useAuth } from './hooks/useAuth.js'
import { useServices } from './hooks/useServices.js'
import {
  Alert,
  Badge,
  Button,
  Card,
  Modal,
  Spinner,
} from './components/common/index.js'
import {
  AppointmentList,
  BookingForm,
  ServiceCard,
} from './components/booking/index.js'
import {
  Footer,
  Navbar,
  Sidebar,
} from './components/layout/index.js'

const navigationItems = [
  { href: '#services', icon: Compass, label: 'Explore services' },
  { href: '#appointments', icon: CalendarClock, label: 'Appointments' },
]

function App() {
  const { isAuthenticated, user } = useAuth()
  const services = useServices()
  const appointments = useAppointments()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [selectedService, setSelectedService] = useState(null)
  const [appointmentToCancel, setAppointmentToCancel] = useState(null)
  const [bookingNotice, setBookingNotice] = useState('')

  const toggleSidebar = useCallback(
    () => setSidebarOpen((open) => !open),
    [],
  )
  const closeSidebar = useCallback(() => setSidebarOpen(false), [])
  const closeBooking = useCallback(() => setSelectedService(null), [])
  const closeCancellation = useCallback(
    () => setAppointmentToCancel(null),
    [],
  )
  const handleBookingSuccess = useCallback(() => {
    setBookingNotice('Your appointment has been booked successfully.')
    setSelectedService(null)
  }, [])

  const handleCancelAppointment = async () => {
    if (!appointmentToCancel) {
      return
    }

    const result = await appointments.cancelAppointment(
      appointmentToCancel._id,
    )
    if (result) {
      setAppointmentToCancel(null)
      setBookingNotice('Your appointment has been cancelled.')
    }
  }

  const welcomeName = user?.name?.trim().split(/\s+/)[0]

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        menuOpen={sidebarOpen}
        onMenuToggle={toggleSidebar}
      />
      <div className="mx-auto flex max-w-[1440px] gap-5 px-4 sm:px-6 lg:gap-8 lg:px-8">
        <Sidebar
          isOpen={sidebarOpen}
          items={navigationItems}
          onClose={closeSidebar}
        />
        <main className="min-w-0 flex-1 pb-12 pt-5 sm:pt-8">
          <section
            aria-labelledby="welcome-heading"
            className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 px-5 py-7 text-white shadow-xl shadow-indigo-950/10 sm:px-8 sm:py-9 lg:px-10"
          >
            <div className="absolute -right-20 -top-32 -z-10 size-80 rounded-full border-[48px] border-white/[0.07]" />
            <div className="absolute -bottom-36 right-28 -z-10 size-64 rounded-full bg-violet-400/20 blur-3xl" />
            <Badge className="border border-white/15 bg-white/10 text-indigo-50 ring-0">
              <Sparkles aria-hidden="true" className="mr-1.5 size-3.5" />
              A calmer way to book
            </Badge>
            <div className="mt-5 max-w-2xl">
              <h1
                className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[2.75rem]"
                id="welcome-heading"
              >
                {welcomeName ? `Good to see you, ${welcomeName}.` : 'Make time for you.'}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base sm:leading-7">
                Find a service, choose a time that works, and leave the
                scheduling details to us.
              </p>
            </div>
            <a
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              href="#services"
            >
              Explore services
              <ArrowDownRight aria-hidden="true" className="size-4" />
            </a>
          </section>

          {bookingNotice ? (
            <Alert
              className="mt-5"
              onDismiss={() => setBookingNotice('')}
              variant="success"
            >
              {bookingNotice}
            </Alert>
          ) : null}

          <section
            aria-label="Booking overview"
            className="mt-5 grid gap-3 sm:grid-cols-2"
          >
            <Card className="flex items-center gap-4" padding="sm">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                <Compass aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Services to explore
                </p>
                <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                  {services.isLoading || services.error
                    ? '—'
                    : services.services.length}
                </p>
              </div>
            </Card>
            <Card className="flex items-center gap-4" padding="sm">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                <CalendarCheck2 aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {isAuthenticated ? 'Your appointments' : 'Your next step'}
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {isAuthenticated
                    ? appointments.isLoading
                      ? 'Loading…'
                      : appointments.error
                        ? 'Unavailable'
                      : `${appointments.appointments.length} booked`
                    : 'Find a service you love'}
                </p>
              </div>
            </Card>
          </section>

          <section
            aria-labelledby="services-heading"
            className="scroll-mt-24 pt-10"
            id="services"
          >
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
                  Curated for you
                </p>
                <h2
                  className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl"
                  id="services-heading"
                >
                  Explore services
                </h2>
                <p className="mt-1.5 text-sm text-slate-500">
                  Pick a service to see its available times.
                </p>
              </div>
              <Button
                leftIcon={RefreshCw}
                onClick={() => services.refresh()}
                size="sm"
                variant="outline"
              >
                Refresh
              </Button>
            </div>

            {services.error ? (
              <div className="grid justify-items-start gap-3">
                <Alert title="We couldn't load services" variant="danger">
                  {services.error.message}
                </Alert>
                <Button onClick={() => services.refresh()} size="sm">
                  Try again
                </Button>
              </div>
            ) : services.isLoading ? (
              <Card className="grid min-h-56 place-items-center">
                <Spinner label="Loading available services" />
              </Card>
            ) : services.services.length === 0 ? (
              <Card className="grid min-h-56 place-items-center text-center">
                <div>
                  <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-500">
                    <Compass aria-hidden="true" className="size-6" />
                  </span>
                  <h3 className="mt-3 font-bold text-slate-900">
                    No services are available yet
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Please check back soon.
                  </p>
                </div>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {services.services.map((service) => (
                  <ServiceCard
                    key={service._id}
                    onBook={setSelectedService}
                    service={service}
                  />
                ))}
              </div>
            )}
          </section>

          <section
            aria-labelledby="appointments-heading"
            className="scroll-mt-24 pt-11"
            id="appointments"
          >
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
                  Your schedule
                </p>
                <h2
                  className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl"
                  id="appointments-heading"
                >
                  Appointments
                </h2>
              </div>
              {isAuthenticated ? (
                <Badge variant="brand">
                  {appointments.appointments.length} total
                </Badge>
              ) : null}
            </div>
            {isAuthenticated ? (
              <AppointmentList
                appointments={appointments.appointments}
                error={appointments.error}
                isLoading={appointments.isLoading}
                onCancel={setAppointmentToCancel}
              />
            ) : (
              <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">
                    Your bookings, all in one place
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-slate-500">
                    Sign in to view and manage your appointments.
                  </p>
                </div>
                <Badge variant="neutral">Account required</Badge>
              </Card>
            )}
          </section>
        </main>
      </div>
      <Footer />

      <Modal
        description="Choose a day and an available time. All schedule times are shown in UTC."
        isOpen={Boolean(selectedService)}
        onClose={closeBooking}
        title={selectedService ? `Book ${selectedService.name}` : undefined}
        size="lg"
      >
        {selectedService ? (
          <BookingForm
            isSubmitting={appointments.isMutating}
            onCancel={closeBooking}
            onSubmit={appointments.createAppointment}
            onSuccess={handleBookingSuccess}
            service={selectedService}
            submissionError={appointments.error}
          />
        ) : null}
      </Modal>

      <Modal
        description="This will cancel the appointment. You can book another time later."
        isOpen={Boolean(appointmentToCancel)}
        onClose={closeCancellation}
        title="Cancel this appointment?"
        size="sm"
      >
        <p className="text-sm leading-6 text-slate-600">
          {appointmentToCancel?.service?.name || 'Your appointment'} on{' '}
          {appointmentToCancel
            ? new Intl.DateTimeFormat(undefined, {
                dateStyle: 'medium',
                timeZone: 'UTC',
              }).format(new Date(appointmentToCancel.startAt))
            : ''}
          . Are you sure you want to cancel?
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            onClick={closeCancellation}
            variant="outline"
          >
            Keep appointment
          </Button>
          <Button
            isLoading={appointments.isMutating}
            onClick={handleCancelAppointment}
            variant="danger"
          >
            Cancel appointment
          </Button>
        </div>
      </Modal>
    </div>
  )
}

export default App
