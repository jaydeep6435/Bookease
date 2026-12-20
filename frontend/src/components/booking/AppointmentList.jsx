import { CalendarClock, CalendarDays, Clock3 } from 'lucide-react'
import { Alert } from '../common/Alert.jsx'
import { Badge } from '../common/Badge.jsx'
import { Button } from '../common/Button.jsx'
import { Card } from '../common/Card.jsx'
import { Spinner } from '../common/Spinner.jsx'

const statusVariants = {
  pending: 'warning',
  confirmed: 'success',
  cancelled: 'neutral',
  completed: 'info',
}

function formatAppointmentDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'Date to be confirmed'
  }

  return `${new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(date)} UTC`
}

export function AppointmentList({
  appointments = [],
  error,
  isLoading = false,
  onCancel,
  onReschedule,
  showCustomer = false,
}) {
  if (isLoading) {
    return (
      <Card className="grid min-h-44 place-items-center">
        <Spinner label="Loading your appointments" />
      </Card>
    )
  }

  if (error && appointments.length === 0) {
    return (
      <Alert title="Appointments could not be loaded" variant="danger">
        {error.message || error}
      </Alert>
    )
  }

  if (appointments.length === 0) {
    return (
      <Card className="grid min-h-52 place-items-center text-center">
        <div>
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
            <CalendarClock aria-hidden="true" className="size-6" />
          </span>
          <h3 className="mt-3 font-bold text-slate-900">No appointments yet</h3>
          <p className="mt-1 max-w-xs text-sm leading-6 text-slate-500">
            When you book a service, its details and status will appear here.
          </p>
        </div>
      </Card>
    )
  }

  return (
    <div className="grid gap-3">
      {error ? (
        <Alert title="Appointments could not be updated" variant="danger">
          {error.message || error}
        </Alert>
      ) : null}
      <ul className="grid gap-3">
        {appointments.map((appointment) => {
          const serviceName =
            typeof appointment.service === 'object'
              ? appointment.service?.name
              : null
          const canManage = ['pending', 'confirmed'].includes(appointment.status)

          return (
            <li key={appointment._id}>
              <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 gap-3.5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-slate-50 text-indigo-600">
                    <CalendarDays aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-bold text-slate-900">
                        {serviceName || 'Booked service'}
                      </h3>
                      <Badge
                        variant={statusVariants[appointment.status] ?? 'neutral'}
                      >
                        {appointment.status || 'pending'}
                      </Badge>
                    </div>
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
                      <Clock3 aria-hidden="true" className="size-4 shrink-0" />
                      {formatAppointmentDate(appointment.startAt)}
                    </p>
                    {appointment.notes ? (
                      <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">
                        {appointment.notes}
                      </p>
                    ) : null}
                    {showCustomer ? (
                      <p className="mt-2 break-all text-xs text-slate-500">
                        Customer reference:{' '}
                        {typeof appointment.customer === 'object'
                          ? appointment.customer?._id ?? appointment.customer?.id
                          : appointment.customer ?? 'Unavailable'}
                      </p>
                    ) : null}
                  </div>
                </div>
                {canManage && (onCancel || onReschedule) ? (
                  <div className="flex shrink-0 gap-2 sm:justify-end">
                    {onReschedule ? (
                      <Button
                        onClick={() => onReschedule(appointment)}
                        size="sm"
                        variant="outline"
                      >
                        Reschedule
                      </Button>
                    ) : null}
                    {onCancel ? (
                      <Button
                        onClick={() => onCancel(appointment._id)}
                        size="sm"
                        variant="ghost"
                      >
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </Card>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
