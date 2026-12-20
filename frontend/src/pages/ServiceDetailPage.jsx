import { useEffect, useState } from 'react'
import { ArrowLeft, Clock3, Sparkles } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { servicesService } from '../api/servicesService.js'
import { BookingModal } from '../components/booking/BookingModal.jsx'
import {
  Alert,
  Badge,
  Button,
  Card,
  PageHeader,
  Spinner,
} from '../components/common/index.js'

function formatPrice(price) {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 2,
  }).format(Number(price) || 0)
}

export function ServiceDetailPage() {
  const { serviceId } = useParams()
  const [loadResult, setLoadResult] = useState({
    error: null,
    requestKey: null,
    service: null,
    serviceId: null,
  })
  const [reloadKey, setReloadKey] = useState(0)
  const [bookingServiceId, setBookingServiceId] = useState(null)
  const [notice, setNotice] = useState('')
  const isLoading =
    loadResult.serviceId !== serviceId || loadResult.requestKey !== reloadKey
  const service = isLoading ? null : loadResult.service
  const error = isLoading ? null : loadResult.error

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    servicesService
      .getById(serviceId, { signal: controller.signal })
      .then((result) => {
        if (active) {
          setLoadResult({
            error: null,
            requestKey: reloadKey,
            service: result,
            serviceId,
          })
        }
      })
      .catch((requestError) => {
        if (active && !controller.signal.aborted) {
          setLoadResult({
            error: requestError,
            requestKey: reloadKey,
            service: null,
            serviceId,
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [reloadKey, serviceId])

  if (isLoading) {
    return (
      <Card className="grid min-h-64 place-items-center">
        <Spinner label="Loading service details" />
      </Card>
    )
  }

  if (error || !service) {
    return (
      <div className="grid justify-items-start gap-4">
        <Link
          className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900"
          to="/services"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          All services
        </Link>
        <Alert title="Service details are unavailable" variant="danger">
          {error?.message || 'This service may no longer be available.'}
        </Alert>
        <Button onClick={() => setReloadKey((current) => current + 1)} size="sm">
          Try again
        </Button>
      </div>
    )
  }

  return (
    <div>
      <Link
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900"
        to="/services"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        All services
      </Link>

      {notice ? (
        <Alert className="mb-5" onDismiss={() => setNotice('')} variant="success">
          {notice}
        </Alert>
      ) : null}

      <Card className="overflow-hidden p-0">
        <div className="relative flex min-h-48 items-end overflow-hidden bg-gradient-to-br from-indigo-100 via-violet-50 to-sky-50 p-7 sm:min-h-60 sm:p-10">
          <div className="absolute -right-5 -top-16 size-64 rounded-full bg-white/50 blur-2xl" />
          <div className="relative flex size-14 items-center justify-center rounded-2xl border border-white/80 bg-white/80 text-indigo-700 shadow-sm">
            <Sparkles aria-hidden="true" className="size-6" />
          </div>
          {service.category ? (
            <Badge className="absolute right-6 top-6 bg-white/85" variant="brand">
              {service.category}
            </Badge>
          ) : null}
        </div>
        <div className="grid gap-8 p-6 sm:p-9 lg:grid-cols-[1fr_auto] lg:items-start">
          <div>
            <PageHeader
              description={service.description}
              eyebrow="Service details"
              title={service.name}
            />
            <p className="flex items-center gap-2 text-sm font-medium text-slate-600">
              <Clock3 aria-hidden="true" className="size-4 text-indigo-600" />
              {service.duration} minutes
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 lg:min-w-64">
            <p className="text-sm font-medium text-slate-500">Price</p>
            <p className="mt-1 text-3xl font-extrabold text-slate-950">
              {formatPrice(service.price)}
            </p>
            <Button className="mt-5 w-full" onClick={() => setBookingServiceId(service._id)}>
              Choose a time
            </Button>
          </div>
        </div>
      </Card>

      {bookingServiceId === service._id ? (
        <BookingModal
          key={service._id}
          onBooked={() => {
            setBookingServiceId(null)
            setNotice('Your appointment has been booked successfully.')
          }}
          onClose={() => setBookingServiceId(null)}
          service={service}
        />
      ) : null}
    </div>
  )
}
