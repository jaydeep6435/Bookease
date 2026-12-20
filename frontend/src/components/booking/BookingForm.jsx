import { useEffect, useState } from 'react'
import { CalendarDays, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { schedulesService } from '../../api/schedulesService.js'
import { useAuth } from '../../hooks/useAuth.js'
import { Alert } from '../common/Alert.jsx'
import { Button } from '../common/Button.jsx'
import { Input } from '../common/Input.jsx'
import { AvailabilityGrid } from './AvailabilityGrid.jsx'

function getProviderId(service) {
  const provider = service?.provider
  return typeof provider === 'object' ? provider?._id ?? provider?.id : provider
}

function getTodayUtc() {
  return new Date().toISOString().slice(0, 10)
}

export function BookingForm({
  onCancel,
  onSubmit,
  onSuccess,
  service,
  submissionError,
  isSubmitting = false,
}) {
  const { isAuthenticated } = useAuth()
  const providerId = getProviderId(service)
  const [selectedDate, setSelectedDate] = useState(getTodayUtc)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState(null)
  const [scheduleResult, setScheduleResult] = useState({
    error: null,
    items: [],
    providerId: null,
  })

  useEffect(() => {
    if (!providerId) {
      return undefined
    }

    const controller = new AbortController()
    let active = true

    schedulesService
      .list({ provider: providerId }, { signal: controller.signal })
      .then((result) => {
        if (active) {
          setScheduleResult({
            error: null,
            items: result.items,
            providerId,
          })
        }
      })
      .catch((requestError) => {
        if (active && !controller.signal.aborted) {
          setScheduleResult({
            error: requestError.message,
            items: [],
            providerId,
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [providerId])

  const isLoadingSchedules =
    Boolean(providerId) && scheduleResult.providerId !== providerId
  const schedules =
    scheduleResult.providerId === providerId ? scheduleResult.items : []
  const scheduleError = providerId
    ? scheduleResult.providerId === providerId
      ? scheduleResult.error
      : null
    : 'Availability is not configured for this service.'
  const dateMinimum = getTodayUtc()
  const visibleError = submissionError?.message || formError

  const handleDateChange = (event) => {
    setSelectedDate(event.target.value)
    setSelectedSlot(null)
    setFormError(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError(null)

    if (!isAuthenticated) {
      setFormError('Sign in before booking an appointment.')
      return
    }
    if (!selectedSlot) {
      setFormError('Choose an available time to continue.')
      return
    }

    try {
      const result = await onSubmit?.({
        serviceId: service._id,
        startAt: selectedSlot.startAt,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      })

      if (result) {
        onSuccess?.(result)
      } else if (!submissionError) {
        setFormError('We could not complete this booking. Please try again.')
      }
    } catch (requestError) {
      setFormError(requestError.message || 'We could not complete this booking.')
    }
  }

  return (
    <form className="grid gap-5" onSubmit={handleSubmit}>
      <div className="flex items-start gap-3 rounded-xl bg-indigo-50/80 p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-indigo-700 shadow-sm">
          <CalendarDays aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <h3 className="font-bold text-slate-900">{service.name}</h3>
          <p className="mt-1 text-sm leading-5 text-slate-600">
            {service.duration} minutes · Price {service.price}
          </p>
        </div>
      </div>

      {!isAuthenticated ? (
        <Alert title="Sign in required" variant="info">
          You can explore available times, but you need to sign in before
          confirming a booking.{' '}
          <Link className="font-semibold underline" to="/login">
            Sign in to continue
          </Link>
          .
        </Alert>
      ) : null}

      {visibleError ? (
        <Alert
          title={
            submissionError
              ? 'Booking could not be completed'
              : 'Check your booking'
          }
          variant={submissionError ? 'danger' : 'warning'}
        >
          {visibleError}
        </Alert>
      ) : null}

      <Input
        id="booking-date"
        label="Choose a date"
        min={dateMinimum}
        name="date"
        onChange={handleDateChange}
        required
        type="date"
        value={selectedDate}
      />

      <AvailabilityGrid
        date={selectedDate}
        duration={service.duration}
        error={scheduleError}
        isLoading={isLoadingSchedules}
        onSelectSlot={(slot) => {
          setSelectedSlot(slot)
          setFormError(null)
        }}
        schedules={schedules}
        selectedSlot={selectedSlot}
      />

      <Input
        as="textarea"
        className="min-h-24 resize-y"
        hint="Optional. Share anything the provider should know."
        label="Notes for the provider"
        maxLength={1000}
        name="notes"
        onChange={(event) => setNotes(event.target.value)}
        placeholder="Add a note (optional)"
        value={notes}
      />

      {selectedSlot ? (
        <p className="flex items-center gap-2 text-sm font-medium text-emerald-700">
          <CheckCircle2 aria-hidden="true" className="size-4" />
          Selected {selectedSlot.label}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button onClick={onCancel} variant="outline">
            Cancel
          </Button>
        ) : null}
        <Button
          disabled={!isAuthenticated || !selectedSlot}
          isLoading={isSubmitting}
          loadingLabel="Confirming booking"
          type="submit"
        >
          Confirm booking
        </Button>
      </div>
    </form>
  )
}
