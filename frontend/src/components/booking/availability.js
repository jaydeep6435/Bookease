const weekdays = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
]

function timeToMinutes(value) {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value || '')) {
    return null
  }
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

function minutesToTime(value) {
  const hours = Math.floor(value / 60)
  const minutes = value % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export function getAvailableSlots(
  schedules = [],
  date,
  duration,
  currentTime = Date.now(),
) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date || '') ||
    !Number.isInteger(duration) ||
    duration < 1
  ) {
    return []
  }

  const dateAtUtcMidnight = new Date(`${date}T00:00:00.000Z`)
  if (
    Number.isNaN(dateAtUtcMidnight.getTime()) ||
    dateAtUtcMidnight.toISOString().slice(0, 10) !== date
  ) {
    return []
  }

  const weekday = weekdays[dateAtUtcMidnight.getUTCDay()]
  const slots = new Map()

  for (const schedule of schedules) {
    if (
      schedule.isAvailable === false ||
      !schedule.availableDays?.includes(weekday)
    ) {
      continue
    }

    for (const timeSlot of schedule.timeSlots ?? []) {
      if (timeSlot.isAvailable === false) {
        continue
      }

      const startMinute = timeToMinutes(timeSlot.startTime)
      const endMinute = timeToMinutes(timeSlot.endTime)
      if (startMinute === null || endMinute === null) {
        continue
      }

      for (
        let minute = startMinute;
        minute + duration <= endMinute;
        minute += duration
      ) {
        const startTime = minutesToTime(minute)
        const endTime = minutesToTime(minute + duration)
        const startAt = `${date}T${startTime}:00.000Z`
        const endAt = `${date}T${endTime}:00.000Z`

        if (Date.parse(startAt) <= currentTime) {
          continue
        }

        slots.set(startAt, {
          endAt,
          endTime,
          label: `${startTime}–${endTime} UTC`,
          startAt,
          startTime,
        })
      }
    }
  }

  return [...slots.values()].sort((left, right) =>
    left.startAt.localeCompare(right.startAt),
  )
}
