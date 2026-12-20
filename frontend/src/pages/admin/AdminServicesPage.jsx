import { useState } from 'react'
import { Pencil, Plus, Scissors, Trash2 } from 'lucide-react'
import { servicesService } from '../../api/servicesService.js'
import {
  Alert,
  Button,
  Card,
  Input,
  Modal,
  PageHeader,
  Spinner,
} from '../../components/common/index.js'
import { useServices } from '../../hooks/useServices.js'

const emptyService = {
  name: '',
  description: '',
  duration: '',
  price: '',
  category: '',
}

function validateService(values) {
  const errors = {}
  if (values.name.trim().length < 2 || values.name.trim().length > 120) {
    errors.name = 'Enter a service name between 2 and 120 characters.'
  }
  if (!values.description.trim() || values.description.trim().length > 2000) {
    errors.description = 'Enter a description up to 2,000 characters.'
  }
  const duration = Number(values.duration)
  if (!Number.isInteger(duration) || duration < 5 || duration > 1440) {
    errors.duration = 'Duration must be between 5 and 1,440 minutes.'
  }
  const price = Number(values.price)
  if (values.price === '' || !Number.isFinite(price) || price < 0) {
    errors.price = 'Enter a non-negative price.'
  }
  if (values.category.trim().length > 80) {
    errors.category = 'Category must be 80 characters or fewer.'
  }
  return errors
}

function ServiceEditor({ initialService, isSaving, onCancel, onSave, requestError }) {
  const [values, setValues] = useState(() => ({
    ...emptyService,
    ...(initialService
      ? {
          name: initialService.name ?? '',
          description: initialService.description ?? '',
          duration: String(initialService.duration ?? ''),
          price: String(initialService.price ?? ''),
          category: initialService.category ?? '',
        }
      : {}),
  }))
  const [errors, setErrors] = useState({})

  const updateValue = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
    setErrors((current) => ({ ...current, [event.target.name]: '' }))
  }

  const submit = (event) => {
    event.preventDefault()
    const nextErrors = validateService(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    onSave({
      name: values.name.trim(),
      description: values.description.trim(),
      duration: Number(values.duration),
      price: Number(values.price),
      ...(values.category.trim() ? { category: values.category.trim() } : {}),
    })
  }

  return (
    <form className="grid gap-4" noValidate onSubmit={submit}>
      {requestError ? (
        <Alert title="Service could not be saved" variant="danger">
          {requestError}
        </Alert>
      ) : null}
      <Input
        error={errors.name}
        label="Service name"
        maxLength={120}
        name="name"
        onChange={updateValue}
        required
        value={values.name}
      />
      <Input
        as="textarea"
        className="min-h-24 resize-y"
        error={errors.description}
        label="Description"
        maxLength={2000}
        name="description"
        onChange={updateValue}
        required
        value={values.description}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          error={errors.duration}
          label="Duration (minutes)"
          max="1440"
          min="5"
          name="duration"
          onChange={updateValue}
          required
          step="1"
          type="number"
          value={values.duration}
        />
        <Input
          error={errors.price}
          label="Price"
          min="0"
          name="price"
          onChange={updateValue}
          required
          step="0.01"
          type="number"
          value={values.price}
        />
      </div>
      <Input
        error={errors.category}
        label="Category (optional)"
        maxLength={80}
        name="category"
        onChange={updateValue}
        value={values.category}
      />
      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
        <Button onClick={onCancel} variant="outline">
          Cancel
        </Button>
        <Button isLoading={isSaving} type="submit">
          {initialService ? 'Save changes' : 'Create service'}
        </Button>
      </div>
    </form>
  )
}

function formatPrice(price) {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 2,
  }).format(Number(price) || 0)
}

export function AdminServicesPage() {
  const services = useServices()
  const [page, setPage] = useState(1)
  const [editingService, setEditingService] = useState(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [serviceToDeactivate, setServiceToDeactivate] = useState(null)
  const [isMutating, setIsMutating] = useState(false)
  const [requestError, setRequestError] = useState('')
  const [notice, setNotice] = useState('')

  const openCreate = () => {
    setEditingService(null)
    setRequestError('')
    setEditorOpen(true)
  }

  const openEdit = (service) => {
    setEditingService(service)
    setRequestError('')
    setEditorOpen(true)
  }

  const saveService = async (values) => {
    setIsMutating(true)
    setRequestError('')
    try {
      if (editingService) {
        await servicesService.update(editingService._id, values)
      } else {
        await servicesService.create(values)
      }
      setPage(1)
      await services.refresh({ page: 1, limit: 20 })
      setEditorOpen(false)
      setNotice(editingService ? 'Service updated.' : 'Service created.')
    } catch (error) {
      setRequestError(error.message || 'The service could not be saved.')
    } finally {
      setIsMutating(false)
    }
  }

  const deactivateService = async () => {
    if (!serviceToDeactivate) {
      return
    }
    setIsMutating(true)
    setRequestError('')
    try {
      await servicesService.remove(serviceToDeactivate._id)
      setPage(1)
      await services.refresh({ page: 1, limit: 20 })
      setNotice(`${serviceToDeactivate.name} was deactivated.`)
      setServiceToDeactivate(null)
    } catch (error) {
      setRequestError(error.message || 'The service could not be deactivated.')
    } finally {
      setIsMutating(false)
    }
  }

  return (
    <div>
      <PageHeader
        actions={
          <Button leftIcon={Plus} onClick={openCreate}>
            Add service
          </Button>
        }
        description="Create and update the services customers can discover and book."
        eyebrow="Admin workspace"
        title="Manage services"
      />

      {notice ? (
        <Alert className="mb-5" onDismiss={() => setNotice('')} variant="success">
          {notice}
        </Alert>
      ) : null}
      {requestError && !editorOpen && !serviceToDeactivate ? (
        <Alert className="mb-5" title="Action unsuccessful" variant="danger">
          {requestError}
        </Alert>
      ) : null}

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
        <Card className="grid min-h-56 place-items-center">
          <Spinner label="Loading services" />
        </Card>
      ) : services.services.length === 0 ? (
        <Card className="grid min-h-56 place-items-center text-center">
          <div>
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-700">
              <Scissors aria-hidden="true" className="size-6" />
            </span>
            <h2 className="mt-3 font-bold text-slate-900">No active services</h2>
            <p className="mt-1 text-sm text-slate-600">
              Add a service to make it available for booking.
            </p>
            <Button className="mt-4" leftIcon={Plus} onClick={openCreate}>
              Add service
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {services.services.map((service) => (
            <Card className="flex h-full flex-col" key={service._id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="break-words text-lg font-bold text-slate-950">
                    {service.name}
                  </h2>
                  {service.category ? (
                    <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-indigo-600">
                      {service.category}
                    </p>
                  ) : null}
                </div>
                <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  Active
                </span>
              </div>
              <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-slate-600">
                {service.description}
              </p>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
                <span className="font-bold text-slate-900">{formatPrice(service.price)}</span>
                <span className="text-slate-500">{service.duration} min</span>
              </div>
              <div className="mt-4 flex gap-2">
                <Button
                  className="flex-1"
                  leftIcon={Pencil}
                  onClick={() => openEdit(service)}
                  size="sm"
                  variant="outline"
                >
                  Edit
                </Button>
                <Button
                  aria-label={`Deactivate ${service.name}`}
                  className="size-9 min-h-9 p-0"
                  onClick={() => {
                    setRequestError('')
                    setServiceToDeactivate(service)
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
                    services.refresh({ page: nextPage, limit: 20 })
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
                    services.refresh({ page: nextPage, limit: 20 })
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

      <p className="mt-6 text-xs leading-5 text-slate-500">
        The API returns active services only. Deactivated services are hidden and
        cannot currently be reactivated from this workspace.
      </p>

      <Modal
        description={
          editingService
            ? 'Changes will be reflected wherever customers can view this service.'
            : 'New services are created for the signed-in admin account.'
        }
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        size="md"
        title={editingService ? 'Edit service' : 'Add a service'}
      >
        <ServiceEditor
          initialService={editingService}
          isSaving={isMutating}
          key={editingService?._id ?? 'new'}
          onCancel={() => setEditorOpen(false)}
          onSave={saveService}
          requestError={requestError}
        />
      </Modal>

      <Modal
        description="This removes the service from public listings. Existing appointments remain in the system."
        isOpen={Boolean(serviceToDeactivate)}
        onClose={() => setServiceToDeactivate(null)}
        size="sm"
        title="Deactivate service?"
      >
        <p className="text-sm leading-6 text-slate-600">
          Deactivate {serviceToDeactivate?.name}? Customers will no longer be able
          to book it.
        </p>
        {requestError ? (
          <Alert className="mt-4" title="Service could not be deactivated" variant="danger">
            {requestError}
          </Alert>
        ) : null}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button onClick={() => setServiceToDeactivate(null)} variant="outline">
            Keep service
          </Button>
          <Button isLoading={isMutating} onClick={deactivateService} variant="danger">
            Deactivate
          </Button>
        </div>
      </Modal>
    </div>
  )
}
