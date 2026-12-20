import { useEffect, useState } from 'react'
import { CalendarClock, Plus, Trash2 } from 'lucide-react'
import { schedulesService } from '../../api/schedulesService.js'
import {
  Alert,
  Button,
  Card,
  Input,
  Modal,
  PageHeader,
  Spinner,
} from '../../components/common/index.js'

const weekdays = [
  ['monday', 'Monday'],
  ['tuesday', 'Tuesday'],
  ['wednesday', 'Wednesday'],
  ['thursday', 'Thursday'],
  ['friday', 'Friday'],
  ['saturday', 'Saturday'],
  ['sunday', 'Sunday'],
]

const newSlot = () => ({ startTime: '', endTime: '', isAvailable: true })

function validateSchedule(values) {
  const errors = []
  if (values.availableDays.length === 0) {
    errors.push('Select at least one available day.')
  }
  if (values.timeSlots.length === 0) {
    errors.push('Add at least one time slot.')
    return errors
  }
  const slots = values.timeSlots
    .map((slot) => ({
      ...slot,
      start: slot.startTime ? slot.startTime.split(':').map(Number) : [],
      end: slot.endTime ? slot.endTime.split(':').map(Number) : [],
    }))
    .map((slot) => ({
      ...slot,
      startMinutes: slot.start[0] * 60 + slot.start[1],
      endMinutes: slot.end[0] * 60 + slot.end[1],
    }))
  if (
    slots.some(
      (slot) =>
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(slot.startTime) ||
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(slot.endTime) ||
        slot.endMinutes <= slot.startMinutes,
    )
  ) {
    errors.push('Each slot needs a valid start and later end time.')
    return errors
  }
  const sorted = [...slots].sort((left, right) => left.startMinutes - right.startMinutes)
  if (
    sorted.some(
      (slot, index) =>
        index > 0 && slot.startMinutes < sorted[index - 1].endMinutes,
    )
  ) {
    errors.push('Time slots must not overlap.')
  }
  return errors
}

function ScheduleEditor({ initialSchedule, isSaving, onCancel, onSave, requestError }) {
  const [values, setValues] = useState(() => ({
    availableDays: initialSchedule?.availableDays ?? [],
    isAvailable: initialSchedule?.isAvailable ?? true,
    timeSlots:
      initialSchedule?.timeSlots?.map((slot) => ({
        startTime: slot.startTime,
        endTime: slot.endTime,
        isAvailable: slot.isAvailable ?? true,
      })) ?? [newSlot()],
  }))
  const [errors, setErrors] = useState([])

  const toggleDay = (day) => {
    setValues((current) => ({
      ...current,
      availableDays: current.availableDays.includes(day)
        ? current.availableDays.filter((item) => item !== day)
        : [...current.availableDays, day],
    }))
  }

  const updateSlot = (index, field, value) => {
    setValues((current) => ({
      ...current,
      timeSlots: current.timeSlots.map((slot, slotIndex) =>
        slotIndex === index ? { ...slot, [field]: value } : slot,
      ),
    }))
  }

  const submit = (event) => {
    event.preventDefault()
    const nextErrors = validateSchedule(values)
    setErrors(nextErrors)
    if (nextErrors.length > 0) {
      return
    }

    onSave({
      availableDays: values.availableDays,
      timeSlots: values.timeSlots,
      ...(initialSchedule ? { isAvailable: values.isAvailable } : {}),
    })
  }

  return (
    <form className="grid gap-5" noValidate onSubmit={submit}>
      {requestError ? (
        <Alert title="Schedule could not be saved" variant="danger">
          {requestError}
        </Alert>
      ) : null}
      {errors.length > 0 ? (
        <Alert title="Check the schedule details" variant="warning">
          <ul className="list-inside list-disc">
            {errors.map((error) => <li key={error}>{error}</li>)}
          </ul>
        </Alert>
      ) : null}

      <fieldset>
        <legend className="text-sm font-semibold text-slate-700">
          Available days
        </legend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {weekdays.map(([day, label]) => (
            <label
              className="flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm text-slate-700"
              key={day}
            >
              <input
                checked={values.availableDays.includes(day)}
                className="size-4 accent-indigo-600"
                onChange={() => toggleDay(day)}
                type="checkbox"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="text-sm font-semibold text-slate-700">
          Time slots (UTC)
        </legend>
        {values.timeSlots.map((slot, index) => (
          <div
            className="grid items-end gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-[1fr_1fr_auto_auto]"
            key={`slot-${index}`}
          >
            <Input
              label={`Slot ${index + 1} start`}
              onChange={(event) => updateSlot(index, 'startTime', event.target.value)}
              required
              type="time"
              value={slot.startTime}
            />
            <Input
              label={`Slot ${index + 1} end`}
              onChange={(event) => updateSlot(index, 'endTime', event.target.value)}
              required
              type="time"
              value={slot.endTime}
            />
            <label className="flex min-h-11 items-center gap-2 text-sm text-slate-700">
              <input
                checked={slot.isAvailable}
                className="size-4 accent-indigo-600"
                onChange={(event) =>
                  updateSlot(index, 'isAvailable', event.target.checked)
                }
                type="checkbox"
              />
              Available
            </label>
            <Button
              aria-label={`Remove slot ${index + 1}`}
              className="size-10 min-h-10 p-0"
              disabled={values.timeSlots.length === 1}
              onClick={() =>
                setValues((current) => ({
                  ...current,
                  timeSlots: current.timeSlots.filter((_, slotIndex) => slotIndex !== index),
                }))
              }
              type="button"
              variant="ghost"
            >
              <Trash2 aria-hidden="true" className="size-4 text-rose-600" />
            </Button>
          </div>
        ))}
        <Button
          className="justify-self-start"
          disabled={values.timeSlots.length >= 100}
          onClick={() =>
            setValues((current) => ({
              ...current,
              timeSlots: [...current.timeSlots, newSlot()],
            }))
          }
          size="sm"
          type="button"
          variant="outline"
        >
          Add time slot
        </Button>
      </fieldset>

      {initialSchedule ? (
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <input
            checked={values.isAvailable}
            className="size-4 accent-indigo-600"
            onChange={(event) =>
              setValues((current) => ({ ...current, isAvailable: event.target.checked }))
            }
            type="checkbox"
          />
          Schedule is available for booking
        </label>
      ) : null}

      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
        <Button onClick={onCancel} variant="outline">
          Cancel
        </Button>
        <Button isLoading={isSaving} type="submit">
          {initialSchedule ? 'Save changes' : 'Create schedule'}
        </Button>
      </div>
    </form>
  )
}

function formatDay(day) {
  return day.charAt(0).toUpperCase() + day.slice(1)
}

function providerReference(provider) {
  if (typeof provider === 'object' && provider) {
    return provider._id ?? provider.id ?? 'Unavailable'
  }
  return provider ?? 'Unavailable'
}

export function AdminSchedulesPage() {
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [loadResult, setLoadResult] = useState({
    error: null,
    page: null,
    pagination: null,
    reloadKey: null,
    schedules: [],
  })
  const [editingSchedule, setEditingSchedule] = useState(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [scheduleToDeactivate, setScheduleToDeactivate] = useState(null)
  const [isMutating, setIsMutating] = useState(false)
  const [requestError, setRequestError] = useState('')
  const [notice, setNotice] = useState('')
  const isLoading =
    loadResult.page !== page || loadResult.reloadKey !== reloadKey
  const loadError = isLoading ? null : loadResult.error
  const schedules = isLoading ? [] : loadResult.schedules
  const pagination = isLoading ? null : loadResult.pagination

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    schedulesService
      .list({ page, limit: 20 }, { signal: controller.signal })
      .then((result) => {
        if (active) {
          setLoadResult({
            error: null,
            page,
            pagination: result.pagination,
            reloadKey,
            schedules: result.items,
          })
        }
      })
      .catch((error) => {
        if (active && !controller.signal.aborted) {
          setLoadResult({
            error,
            page,
            pagination: null,
            reloadKey,
            schedules: [],
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [page, reloadKey])

  const refresh = () => setReloadKey((current) => current + 1)

  const saveSchedule = async (values) => {
    setIsMutating(true)
    setRequestError('')
    try {
      if (editingSchedule) {
        await schedulesService.update(editingSchedule._id, values)
      } else {
        await schedulesService.create(values)
      }
      setEditorOpen(false)
      setNotice(editingSchedule ? 'Schedule updated.' : 'Schedule created.')
      refresh()
    } catch (error) {
      setRequestError(error.message || 'The schedule could not be saved.')
    } finally {
      setIsMutating(false)
    }
  }

  const deactivateSchedule = async () => {
    if (!scheduleToDeactivate) {
      return
    }
    setIsMutating(true)
    setRequestError('')
    try {
      await schedulesService.remove(scheduleToDeactivate._id)
      setNotice('Schedule deactivated.')
      setScheduleToDeactivate(null)
      refresh()
    } catch (error) {
      setRequestError(error.message || 'The schedule could not be deactivated.')
    } finally {
      setIsMutating(false)
    }
  }

  const openCreate = () => {
    setEditingSchedule(null)
    setRequestError('')
    setEditorOpen(true)
  }

  const openEdit = (schedule) => {
    setEditingSchedule(schedule)
    setRequestError('')
    setEditorOpen(true)
  }

  return (
    <div>
      <PageHeader
        actions={
          <Button leftIcon={Plus} onClick={openCreate}>
            Add schedule
          </Button>
        }
        description="Set the days and time ranges customers can book. Schedule times are interpreted as UTC."
        eyebrow="Admin workspace"
        title="Manage schedules"
      />

      {notice ? (
        <Alert className="mb-5" onDismiss={() => setNotice('')} variant="success">
          {notice}
        </Alert>
      ) : null}
      {requestError && !editorOpen && !scheduleToDeactivate ? (
        <Alert className="mb-5" title="Action unsuccessful" variant="danger">
          {requestError}
        </Alert>
      ) : null}
      {loadError ? (
        <div className="grid justify-items-start gap-3">
          <Alert title="Schedules could not be loaded" variant="danger">
            {loadError.message}
          </Alert>
          <Button onClick={refresh} size="sm">
            Try again
          </Button>
        </div>
      ) : isLoading ? (
        <Card className="grid min-h-56 place-items-center">
          <Spinner label="Loading schedules" />
        </Card>
      ) : schedules.length === 0 ? (
        <Card className="grid min-h-56 place-items-center text-center">
          <div>
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-700">
              <CalendarClock aria-hidden="true" className="size-6" />
            </span>
            <h2 className="mt-3 font-bold text-slate-900">No available schedules</h2>
            <p className="mt-1 text-sm text-slate-600">
              Create a schedule to offer customers appointment times.
            </p>
            <Button className="mt-4" leftIcon={Plus} onClick={openCreate}>
              Add schedule
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {schedules.map((schedule) => (
              <Card className="flex flex-col" key={schedule._id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-slate-950">
                      {schedule.availableDays.map(formatDay).join(', ')}
                    </h2>
                    <p className="mt-1 break-all text-xs text-slate-500">
                      Provider: {providerReference(schedule.provider)}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    Available
                  </span>
                </div>
                <ul className="mt-4 grid gap-2">
                  {schedule.timeSlots.map((slot, index) => (
                    <li
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
                      key={`${slot.startTime}-${slot.endTime}-${index}`}
                    >
                      <span className="font-medium text-slate-800">
                        {slot.startTime}–{slot.endTime} UTC
                      </span>
                      <span className={slot.isAvailable ? 'text-emerald-700' : 'text-slate-500'}>
                        {slot.isAvailable ? 'Open' : 'Unavailable'}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex gap-2 pt-5">
                  <Button
                    className="flex-1"
                    onClick={() => openEdit(schedule)}
                    size="sm"
                    variant="outline"
                  >
                    Edit
                  </Button>
                  <Button
                    aria-label={`Deactivate schedule ${schedule.availableDays.map(formatDay).join(', ')}`}
                    className="size-9 min-h-9 p-0"
                    onClick={() => {
                      setRequestError('')
                      setScheduleToDeactivate(schedule)
                    }}
                    size="sm"
                    variant="ghost"
                  >
                    <Trash2 aria-hidden="true" className="size-4 text-rose-600" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
          {pagination?.totalPages > 1 ? (
            <div className="mt-5 flex items-center justify-between gap-3">
              <p aria-live="polite" className="text-sm text-slate-500">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  disabled={pagination.page <= 1 || isLoading}
                  onClick={() => setPage(pagination.page - 1)}
                  size="sm"
                  variant="outline"
                >
                  Previous
                </Button>
                <Button
                  disabled={pagination.page >= pagination.totalPages || isLoading}
                  onClick={() => setPage(pagination.page + 1)}
                  size="sm"
                  variant="outline"
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}

      <p className="mt-6 text-xs leading-5 text-slate-500">
        The API lists available schedules only. Deactivated schedules are hidden
        and cannot currently be reactivated from this workspace.
      </p>

      <Modal
        description="The provider is assigned by the backend from your admin account."
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        size="lg"
        title={editingSchedule ? 'Edit schedule' : 'Add a schedule'}
      >
        <ScheduleEditor
          initialSchedule={editingSchedule}
          isSaving={isMutating}
          key={editingSchedule?._id ?? 'new'}
          onCancel={() => setEditorOpen(false)}
          onSave={saveSchedule}
          requestError={requestError}
        />
      </Modal>

      <Modal
        description="Customers will no longer be able to book this schedule."
        isOpen={Boolean(scheduleToDeactivate)}
        onClose={() => setScheduleToDeactivate(null)}
        size="sm"
        title="Deactivate schedule?"
      >
        <p className="text-sm leading-6 text-slate-600">
          Deactivate this schedule? Existing appointments will remain unchanged.
        </p>
        {requestError ? (
          <Alert className="mt-4" title="Schedule could not be deactivated" variant="danger">
            {requestError}
          </Alert>
        ) : null}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button onClick={() => setScheduleToDeactivate(null)} variant="outline">
            Keep schedule
          </Button>
          <Button isLoading={isMutating} onClick={deactivateSchedule} variant="danger">
            Deactivate
          </Button>
        </div>
      </Modal>
    </div>
  )
}
