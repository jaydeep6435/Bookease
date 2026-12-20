import { useAppointments } from '../../hooks/useAppointments.js'
import { BookingForm } from './BookingForm.jsx'
import { Modal } from '../common/Modal.jsx'

export function BookingModal({ onBooked, onClose, service }) {
  const appointments = useAppointments()

  return (
    <Modal
      description="Choose a day and an available time. All schedule times are shown in UTC."
      isOpen={Boolean(service)}
      onClose={onClose}
      size="lg"
      title={service ? `Book ${service.name}` : undefined}
    >
      {service ? (
        <BookingForm
          isSubmitting={appointments.isMutating}
          onCancel={onClose}
          onSubmit={appointments.createAppointment}
          onSuccess={onBooked}
          service={service}
          submissionError={appointments.error}
        />
      ) : null}
    </Modal>
  )
}
