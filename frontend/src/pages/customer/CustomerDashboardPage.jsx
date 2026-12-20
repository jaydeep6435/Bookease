import { CalendarCheck2, Compass, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AppointmentList } from '../../components/booking/AppointmentList.jsx'
import {
  Alert,
  Badge,
  Button,
  Card,
  PageHeader,
} from '../../components/common/index.js'
import { useAppointments } from '../../hooks/useAppointments.js'
import { useAuth } from '../../hooks/useAuth.js'
import { useServices } from '../../hooks/useServices.js'

function isUpcomingAppointment(appointment) {
  return (
    ['pending', 'confirmed'].includes(appointment.status) &&
    new Date(appointment.startAt).getTime() >= Date.now()
  )
}

export function CustomerDashboardPage() {
  const { user } = useAuth()
  const appointments = useAppointments()
  const services = useServices()
  const firstName = user?.name?.trim().split(/\s+/)[0]
  const upcoming = appointments.appointments.filter(isUpcomingAppointment)

  return (
    <div>
      <PageHeader
        actions={
          <Link
            className="inline-flex min-h-10 items-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
            to="/services"
          >
            Browse services
          </Link>
        }
        description="A quick look at your bookings and the services available to you."
        eyebrow="Customer workspace"
        title={firstName ? `Welcome, ${firstName}` : 'Your dashboard'}
      />

      {services.error ? (
        <Alert className="mb-4" title="Services could not be loaded" variant="danger">
          {services.error.message}
        </Alert>
      ) : null}

      <section aria-label="Account overview" className="grid gap-4 sm:grid-cols-2">
        <Card className="flex items-center gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
            <CalendarCheck2 aria-hidden="true" className="size-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-500">Upcoming appointments</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-950">
              {appointments.isLoading ? '—' : upcoming.length}
            </p>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
            <Compass aria-hidden="true" className="size-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-500">Available services</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-950">
              {services.isLoading || services.error ? '—' : services.services.length}
            </p>
          </div>
        </Card>
      </section>

      <section aria-labelledby="upcoming-heading" className="mt-9">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
              Your schedule
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-950" id="upcoming-heading">
              Upcoming appointments
            </h2>
          </div>
          <Link className="text-sm font-semibold text-indigo-700 hover:text-indigo-900" to="/appointments">
            View all
          </Link>
        </div>
        {appointments.error && appointments.appointments.length === 0 ? (
          <div className="grid justify-items-start gap-3">
            <AppointmentList
              appointments={appointments.appointments}
              error={appointments.error}
              isLoading={appointments.isLoading}
            />
            <Button onClick={() => appointments.refresh()} size="sm">
              Try again
            </Button>
          </div>
        ) : upcoming.length > 0 ? (
          <AppointmentList
            appointments={upcoming.slice(0, 3)}
            error={appointments.error}
            isLoading={appointments.isLoading}
          />
        ) : appointments.isLoading ? (
          <AppointmentList isLoading />
        ) : (
          <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
                <Sparkles aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h3 className="font-bold text-slate-900">No upcoming appointments</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Browse available services when you're ready to make a booking.
                </p>
              </div>
            </div>
            <Badge variant="neutral">You're all caught up</Badge>
          </Card>
        )}
      </section>
    </div>
  )
}
