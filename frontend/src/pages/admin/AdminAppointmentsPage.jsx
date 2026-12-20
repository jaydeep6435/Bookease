import { useState } from 'react'
import { AppointmentList } from '../../components/booking/AppointmentList.jsx'
import {
  Alert,
  Button,
  Input,
  Modal,
  PageHeader,
} from '../../components/common/index.js'
import { useAppointments } from '../../hooks/useAppointments.js'

function getUtcFields(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return { date: '', time: '' }
  }
  const iso = date.toISOString()
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) }
}

function RescheduleForm({ appointment, error, isSaving, onCancel, onSave }) {
  const initial = getUtcFields(appointment.startAt)
  const [date, setDate] = useState(initial.date)
  const [time, setTime] = useState(initial.time)
  const [formError, setFormError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setFormError('')
    if (!date || !time) {
      setFormError('Choose both a date and time.')
      return
    }

    const startAt = new Date(`${date}T${time}:00.000Z`)
    if (Number.isNaN(startAt.getTime())) {
      setFormError('Choose a valid date and time.')
      return
    }
    const result = await onSave({ startAt: startAt.toISOString() })
    if (!result && !error) {
      setFormError('The appointment could not be rescheduled. Please try again.')
    }
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      {error ? (
        <Alert title="Appointment could not be rescheduled" variant="danger">
          {error.message || error}
        </Alert>
      ) : formError ? (
        <Alert title="Check the new appointment time" variant="warning">
          {formError}
        </Alert>
      ) : null}
      <Input
        hint="Dates and times are interpreted as UTC."
        label="New date"
        min={new Date().toISOString().slice(0, 10)}
        onChange={(event) => setDate(event.target.value)}
        required
        type="date"
        value={date}
      />
      <Input
        label="New time (UTC)"
        onChange={(event) => setTime(event.target.value)}
        required
        type="time"
        value={time}
      />
      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
        <Button onClick={onCancel} variant="outline">
          Keep current time
        </Button>
        <Button isLoading={isSaving} type="submit">
          Save new time
        </Button>
      </div>
    </form>
  )
}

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

export function AdminAppointmentsPage() {
  const appointments = useAppointments()
  const [status, setStatus] = useState('')
  const [appointmentToCancel, setAppointmentToCancel] = useState(null)
  const [appointmentToReschedule, setAppointmentToReschedule] = useState(null)
  const [notice, setNotice] = useState('')
  const selectedAppointment = appointments.appointments.find(
    (appointment) => appointment._id === appointmentToCancel,
  )

  const applyFilter = (event) => {
    event.preventDefault()
    appointments.refresh({
      ...(status ? { status } : {}),
      page: 1,
      limit: 20,
    })
  }

  const changePage = (nextPage) => {
    appointments.refresh({
      ...(status ? { status } : {}),
      page: nextPage,
      limit: 20,
    })
  }

  const cancelAppointment = async () => {
    if (!appointmentToCancel) {
      return
    }
    const result = await appointments.cancelAppointment(appointmentToCancel)
    if (result) {
      setAppointmentToCancel(null)
      setNotice('Appointment cancelled.')
    }
  }

  const rescheduleAppointment = async (changes) => {
    if (!appointmentToReschedule) {
      return null
    }
    const result = await appointments.rescheduleAppointment(
      appointmentToReschedule._id,
      changes,
    )
    if (result) {
      setAppointmentToReschedule(null)
      setNotice('Appointment rescheduled.')
    }
    return result
  }

  return (
    <div>
      <PageHeader
        description="Review customer bookings and make schedule changes when needed."
        eyebrow="Admin workspace"
        title="Appointments"
      />

      {notice ? (
        <Alert className="mb-5" onDismiss={() => setNotice('')} variant="success">
          {notice}
        </Alert>
      ) : null}

      <form
        aria-label="Filter appointments"
        className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={applyFilter}
      >
        <Input
          as="select"
          label="Status"
          onChange={(event) => setStatus(event.target.value)}
          value={status}
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
          <option value="completed">Completed</option>
        </Input>
        <Button type="submit">Apply filter</Button>
      </form>

      <AppointmentList
        appointments={appointments.appointments}
        error={appointments.error}
        isLoading={appointments.isLoading}
        onCancel={setAppointmentToCancel}
        onReschedule={setAppointmentToReschedule}
        showCustomer
      />
      {appointments.error ? (
        <Button
          className="mt-4"
          onClick={() =>
            appointments.refresh({
              ...(status ? { status } : {}),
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
        description="The appointment will be checked against the provider's current availability."
        isOpen={Boolean(appointmentToReschedule)}
        onClose={() => setAppointmentToReschedule(null)}
        size="sm"
        title="Reschedule appointment"
      >
        {appointmentToReschedule ? (
          <RescheduleForm
            appointment={appointmentToReschedule}
            error={appointments.error}
            isSaving={appointments.isMutating}
            onCancel={() => setAppointmentToReschedule(null)}
            onSave={rescheduleAppointment}
          />
        ) : null}
      </Modal>

      <Modal
        description="This cancels the booking for the customer."
        isOpen={Boolean(appointmentToCancel)}
        onClose={() => setAppointmentToCancel(null)}
        size="sm"
        title="Cancel appointment?"
      >
        <p className="text-sm leading-6 text-slate-600">
          Cancel the booking scheduled for{' '}
          {selectedAppointment ? formatUtcDate(selectedAppointment.startAt) : ''}?
        </p>
        {appointments.error ? (
          <Alert className="mt-4" title="Cancellation failed" variant="danger">
            {appointments.error.message}
          </Alert>
        ) : null}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button onClick={() => setAppointmentToCancel(null)} variant="outline">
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
