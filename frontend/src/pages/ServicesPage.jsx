import { useState } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'
import { BookingModal, ServiceCard } from '../components/booking/index.js'
import {
  Alert,
  Button,
  Card,
  Input,
  PageHeader,
  Spinner,
} from '../components/common/index.js'
import { useServices } from '../hooks/useServices.js'

export function ServicesPage() {
  const services = useServices()
  const [selectedService, setSelectedService] = useState(null)
  const [page, setPage] = useState(1)
  const [appliedFilters, setAppliedFilters] = useState({})
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    minPrice: '',
    maxPrice: '',
  })
  const [notice, setNotice] = useState('')

  const updateFilter = (event) => {
    setFilters((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))
  }

  const submitFilters = (event) => {
    event.preventDefault()
    const params = Object.fromEntries(
      Object.entries(filters)
        .map(([key, value]) => [key, value.trim()])
        .filter(([, value]) => value !== ''),
    )
    setAppliedFilters(params)
    setPage(1)
    services.refresh({ ...params, page: 1, limit: 20 })
  }

  const clearFilters = () => {
    setFilters({ search: '', category: '', minPrice: '', maxPrice: '' })
    setAppliedFilters({})
    setPage(1)
    services.refresh({ page: 1, limit: 20 })
  }

  return (
    <div>
      <PageHeader
        description="Browse available services, compare details, and choose a time that works for you."
        eyebrow="Book with confidence"
        title="Explore services"
      />

      {notice ? (
        <Alert className="mb-5" onDismiss={() => setNotice('')} variant="success">
          {notice}
        </Alert>
      ) : null}

      <Card className="mb-6" padding="sm">
        <form
          aria-label="Filter services"
          className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-5"
          onSubmit={submitFilters}
        >
          <Input
            icon={Search}
            label="Search"
            name="search"
            onChange={updateFilter}
            placeholder="Name or description"
            value={filters.search}
          />
          <Input
            label="Category"
            name="category"
            onChange={updateFilter}
            placeholder="Category"
            value={filters.category}
          />
          <Input
            label="Minimum price"
            min="0"
            name="minPrice"
            onChange={updateFilter}
            type="number"
            value={filters.minPrice}
          />
          <Input
            label="Maximum price"
            min="0"
            name="maxPrice"
            onChange={updateFilter}
            type="number"
            value={filters.maxPrice}
          />
          <div className="flex gap-2">
            <Button className="flex-1" leftIcon={SlidersHorizontal} type="submit">
              Apply
            </Button>
            <Button onClick={clearFilters} type="button" variant="outline">
              Clear
            </Button>
          </div>
        </form>
      </Card>

      {services.error ? (
        <div className="grid justify-items-start gap-3">
          <Alert title="Services could not be loaded" variant="danger">
            {services.error.message}
          </Alert>
          <Button onClick={() => services.refresh()} size="sm">
            Try again
          </Button>
        </div>
      ) : services.isLoading ? (
        <Card className="grid min-h-64 place-items-center">
          <Spinner label="Loading services" />
        </Card>
      ) : services.services.length === 0 ? (
        <Card className="grid min-h-64 place-items-center text-center">
          <div>
            <h2 className="font-bold text-slate-900">No matching services</h2>
            <p className="mt-1 text-sm text-slate-600">
              Try adjusting your search or clearing the filters.
            </p>
            <Button className="mt-4" onClick={clearFilters} variant="outline">
              Clear filters
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500" aria-live="polite">
            Showing {services.services.length} available service
            {services.services.length === 1 ? '' : 's'}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {services.services.map((service) => (
              <ServiceCard
                detailsTo={`/services/${service._id}`}
                key={service._id}
                onBook={setSelectedService}
                service={service}
              />
            ))}
          </div>
          {services.pagination?.totalPages > 1 ? (
            <div className="mt-5 flex items-center justify-between gap-3">
              <p aria-live="polite" className="text-sm text-slate-500">
                Page {services.pagination.page} of {services.pagination.totalPages}
                {page !== services.pagination.page ? ` (loading page ${page})` : ''}
              </p>
              <div className="flex gap-2">
                <Button
                  disabled={services.pagination.page <= 1 || services.isLoading}
                  onClick={() => {
                    const nextPage = services.pagination.page - 1
                    setPage(nextPage)
                    services.refresh({ ...appliedFilters, page: nextPage, limit: 20 })
                  }}
                  size="sm"
                  variant="outline"
                >
                  Previous
                </Button>
                <Button
                  disabled={
                    services.pagination.page >= services.pagination.totalPages ||
                    services.isLoading
                  }
                  onClick={() => {
                    const nextPage = services.pagination.page + 1
                    setPage(nextPage)
                    services.refresh({ ...appliedFilters, page: nextPage, limit: 20 })
                  }}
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

      {selectedService ? (
        <BookingModal
          key={selectedService._id}
          onBooked={() => {
            setNotice('Your appointment has been booked successfully.')
            setSelectedService(null)
          }}
          onClose={() => setSelectedService(null)}
          service={selectedService}
        />
      ) : null}
    </div>
  )
}
