import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AppointmentList } from '../../components/booking/AppointmentList.jsx'
import {
  Alert,
  Button,
  Modal,
  PageHeader,
} from '../../components/common/index.js'
import { useAppointments } from '../../hooks/useAppointments.js'

function formatUtcDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'the scheduled time'
  }
  return `${new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(date)} UTC`
}

export function MyAppointmentsPage() {
  const appointments = useAppointments()
  const [appointmentToCancel, setAppointmentToCancel] = useState(null)
  const [notice, setNotice] = useState('')
  const selectedAppointment = appointments.appointments.find(
    (appointment) => appointment._id === appointmentToCancel,
  )

  const changePage = (nextPage) => {
    appointments.refresh({ page: nextPage, limit: 20 })
  }

  const cancelAppointment = async () => {
    if (!appointmentToCancel) {
      return
    }

    const result = await appointments.cancelAppointment(appointmentToCancel)
    if (result) {
      setAppointmentToCancel(null)
      setNotice('Your appointment has been cancelled.')
    }
  }

  return (
    <div>
      <PageHeader
        actions={
          <Link
            className="inline-flex min-h-10 items-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
            to="/services"
          >
            Book a service
          </Link>
        }
        description="Review your booking times and cancel appointments you no longer need."
        eyebrow="Customer workspace"
        title="My appointments"
      />

      {notice ? (
        <Alert className="mb-5" onDismiss={() => setNotice('')} variant="success">
          {notice}
        </Alert>
      ) : null}

      <AppointmentList
        appointments={appointments.appointments}
        error={appointments.error}
        isLoading={appointments.isLoading}
        onCancel={setAppointmentToCancel}
      />
      {appointments.error ? (
        <Button
          className="mt-4"
          onClick={() =>
            appointments.refresh({
              page: appointments.pagination?.page ?? 1,
              limit: 20,
            })
          }
          size="sm"
          variant="outline"
        >
          Try again
        </Button>
      ) : null}

      {appointments.pagination?.totalPages > 1 ? (
        <div className="mt-5 flex items-center justify-between gap-3">
          <p aria-live="polite" className="text-sm text-slate-500">
            Page {appointments.pagination.page} of {appointments.pagination.totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              disabled={appointments.pagination.page <= 1 || appointments.isLoading}
              onClick={() => changePage(appointments.pagination.page - 1)}
              size="sm"
              variant="outline"
            >
              Previous
            </Button>
            <Button
              disabled={
                appointments.pagination.page >= appointments.pagination.totalPages ||
                appointments.isLoading
              }
              onClick={() => changePage(appointments.pagination.page + 1)}
              size="sm"
              variant="outline"
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <Modal
        description="This will cancel the appointment. You can book another time later."
        isOpen={Boolean(appointmentToCancel)}
        onClose={() => setAppointmentToCancel(null)}
        size="sm"
        title="Cancel this appointment?"
      >
        <p className="text-sm leading-6 text-slate-600">
          {typeof selectedAppointment?.service === 'object'
            ? selectedAppointment.service?.name
            : 'Your appointment'}{' '}
          on {selectedAppointment ? formatUtcDate(selectedAppointment.startAt) : ''}.
          Are you sure you want to cancel?
        </p>
        {appointments.error ? (
          <Alert className="mt-4" title="Cancellation failed" variant="danger">
            {appointments.error.message}
          </Alert>
        ) : null}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            onClick={() => setAppointmentToCancel(null)}
            variant="outline"
          >
            Keep appointment
          </Button>
          <Button
            isLoading={appointments.isMutating}
            onClick={cancelAppointment}
            variant="danger"
          >
            Cancel appointment
          </Button>
        </div>
      </Modal>
    </div>
  )
}
