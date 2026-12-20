import { useEffect, useState } from 'react'
import {
  CalendarCheck2,
  CalendarClock,
  CircleDollarSign,
  Compass,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { schedulesService } from '../../api/schedulesService.js'
import { AppointmentList } from '../../components/booking/AppointmentList.jsx'
import {
  Alert,
  Card,
  PageHeader,
  Spinner,
} from '../../components/common/index.js'
import { useAppointments } from '../../hooks/useAppointments.js'
import { useServices } from '../../hooks/useServices.js'

export function AdminDashboardPage() {
  const services = useServices()
  const appointments = useAppointments()
  const [scheduleData, setScheduleData] = useState({
    error: null,
    isLoading: true,
    pagination: null,
  })

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    schedulesService
      .list({ limit: 100 }, { signal: controller.signal })
      .then((result) => {
        if (active) {
          setScheduleData({
            error: null,
            isLoading: false,
            pagination: result.pagination,
          })
        }
      })
      .catch((error) => {
        if (active && !controller.signal.aborted) {
          setScheduleData({
            error,
            isLoading: false,
            pagination: null,
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [])

  const stats = [
    {
      icon: Compass,
      label: 'Active services',
      value: services.pagination?.totalItems ?? services.services.length,
      isLoading: services.isLoading,
    },
    {
      icon: CalendarClock,
      label: 'Available schedules',
      value: scheduleData.pagination?.totalItems ?? 0,
      isLoading: scheduleData.isLoading,
    },
    {
      icon: CalendarCheck2,
      label: 'Appointments',
      value: appointments.pagination?.totalItems ?? 0,
      isLoading: appointments.isLoading,
    },
  ]

  return (
    <div>
      <PageHeader
        description="Manage the services and schedules customers can book, and review their appointments."
        eyebrow="Admin workspace"
        title="Overview"
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map(({ icon: Icon, label, value, isLoading }) => (
          <Card className="flex items-center gap-4" key={label}>
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-500">{label}</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-950">
                {isLoading ? '—' : value}
              </p>
            </div>
          </Card>
        ))}
      </div>

      {services.error ? (
        <Alert className="mt-5" title="Service totals unavailable" variant="danger">
          {services.error.message}
        </Alert>
      ) : null}
      {scheduleData.error ? (
        <Alert className="mt-5" title="Schedule totals unavailable" variant="danger">
          {scheduleData.error.message}
        </Alert>
      ) : null}
      {appointments.error ? (
        <Alert className="mt-5" title="Appointment totals unavailable" variant="danger">
          {appointments.error.message}
        </Alert>
      ) : null}

      <section className="mt-9">
        <h2 className="text-xl font-extrabold tracking-tight text-slate-950">
          Quick management
        </h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {[
            { to: '/admin/services', title: 'Manage services', detail: 'Create and update the services you offer.' },
            { to: '/admin/schedules', title: 'Manage schedules', detail: 'Set available weekdays and time slots.' },
            { to: '/admin/appointments', title: 'Review appointments', detail: 'View, cancel, or reschedule bookings.' },
          ].map(({ to, title, detail }) => (
            <Link
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600"
              key={to}
              to={to}
            >
              <h3 className="font-bold text-slate-900">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">{detail}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-9">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
              Latest
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-950">
              Recent appointments
            </h2>
          </div>
          <Link className="text-sm font-semibold text-indigo-700 hover:text-indigo-900" to="/admin/appointments">
            Manage appointments
          </Link>
        </div>
        {appointments.isLoading ? (
          <Card className="grid min-h-44 place-items-center">
            <Spinner label="Loading appointments" />
          </Card>
        ) : (
          <AppointmentList
            appointments={appointments.appointments.slice(0, 5)}
            error={appointments.error}
            showCustomer
          />
        )}
      </section>

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3.5 text-sm leading-6 text-sky-900">
        <CircleDollarSign aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <p>
          The current API lists active services and available schedules only.
          Deactivated records are hidden, and there is no reactivation endpoint.
        </p>
      </div>
    </div>
  )
}
