import { ArrowUpRight, Clock3, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../common/Badge.jsx'
import { Button } from '../common/Button.jsx'
import { Card } from '../common/Card.jsx'

function formatDuration(minutes = 0) {
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (hours && remainingMinutes) {
    return `${hours} hr ${remainingMinutes} min`
  }
  if (hours) {
    return `${hours} ${hours === 1 ? 'hour' : 'hours'}`
  }
  return `${remainingMinutes} min`
}

function formatPrice(price) {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 2,
  }).format(Number(price) || 0)
}

export function ServiceCard({
  detailsTo,
  isBookingDisabled = false,
  onBook,
  service,
}) {
  return (
    <Card
      as="article"
      className="group flex h-full flex-col overflow-hidden"
      interactive
      padding="none"
    >
      <div className="relative flex min-h-32 items-end overflow-hidden bg-gradient-to-br from-indigo-100 via-violet-50 to-sky-50 p-5">
        <div className="absolute -right-4 -top-8 size-36 rounded-full bg-white/50 blur-2xl transition duration-500 group-hover:scale-125" />
        <div className="relative flex size-12 items-center justify-center rounded-2xl border border-white/80 bg-white/80 text-indigo-700 shadow-sm backdrop-blur">
          <Sparkles aria-hidden="true" className="size-5" />
        </div>
        {service.category ? (
          <Badge className="absolute right-4 top-4 bg-white/85" variant="brand">
            {service.category}
          </Badge>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold tracking-tight text-slate-950">
          {service.name}
        </h3>
        <p className="mt-2 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-slate-600">
          {service.description}
        </p>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Price</p>
            <p className="mt-0.5 text-lg font-bold text-slate-900">
              {formatPrice(service.price)}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Clock3 aria-hidden="true" className="size-3.5" />
            {formatDuration(service.duration)}
          </span>
        </div>
        <div className={`mt-4 grid gap-2 ${detailsTo ? 'grid-cols-2' : ''}`}>
          {detailsTo ? (
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              to={detailsTo}
            >
              Details
            </Link>
          ) : null}
          <Button
            className="w-full"
            disabled={isBookingDisabled}
            onClick={() => onBook?.(service)}
            rightIcon={ArrowUpRight}
          >
            Choose a time
          </Button>
        </div>
      </div>
    </Card>
  )
}
