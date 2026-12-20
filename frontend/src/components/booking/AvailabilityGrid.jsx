import { CalendarDays, Clock3 } from 'lucide-react'
import { Alert } from '../common/Alert.jsx'
import { Badge } from '../common/Badge.jsx'
import { Button } from '../common/Button.jsx'
import { Card } from '../common/Card.jsx'
import { Spinner } from '../common/Spinner.jsx'
import { getAvailableSlots } from './availability.js'

export function AvailabilityGrid({
  date,
  duration,
  error,
  isLoading = false,
  onSelectSlot,
  schedules = [],
  selectedSlot,
}) {
  const slots = getAvailableSlots(schedules, date, duration)
  const selectedStartAt =
    typeof selectedSlot === 'string' ? selectedSlot : selectedSlot?.startAt

  return (
    <section aria-labelledby="availability-heading">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h3
            className="text-sm font-bold text-slate-900"
            id="availability-heading"
          >
            Available times
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Times are shown in UTC
          </p>
        </div>
        <Badge variant="neutral">
          <Clock3 aria-hidden="true" className="mr-1 size-3" />
          {duration} min
        </Badge>
      </div>

      {error ? (
        <Alert className="mb-3" title="Availability unavailable" variant="danger">
          {error}
        </Alert>
      ) : null}

      {isLoading ? (
        <Card className="grid min-h-28 place-items-center" padding="sm">
          <Spinner label="Checking availability" />
        </Card>
      ) : error ? null : !date ? (
        <Card className="grid min-h-28 place-items-center text-center" padding="sm">
          <div>
            <CalendarDays
              aria-hidden="true"
              className="mx-auto mb-2 size-5 text-slate-400"
            />
            <p className="text-sm text-slate-600">Choose a date to see open times.</p>
          </div>
        </Card>
      ) : slots.length === 0 ? (
        <Card className="grid min-h-28 place-items-center text-center" padding="sm">
          <p className="max-w-xs text-sm leading-6 text-slate-600">
            No open times are listed for this date. Try another day.
          </p>
        </Card>
      ) : (
        <div
          aria-label="Available appointment times"
          className="grid grid-cols-2 gap-2 sm:grid-cols-3"
          role="group"
        >
          {slots.map((slot) => {
            const isSelected = slot.startAt === selectedStartAt

            return (
              <Button
                aria-pressed={isSelected}
                className="w-full justify-center"
                key={slot.startAt}
                onClick={() => onSelectSlot?.(slot)}
                size="sm"
                variant={isSelected ? 'primary' : 'outline'}
              >
                {slot.label.replace(' UTC', '')}
              </Button>
            )
          })}
        </div>
      )}
    </section>
  )
}
