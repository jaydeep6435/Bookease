import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AdminRoute } from './layout/AdminRoute.jsx'
import { Sidebar } from './layout/Sidebar.jsx'
import { ProtectedRoute } from './layout/ProtectedRoute.jsx'
import { AppointmentList } from './booking/AppointmentList.jsx'
import { AvailabilityGrid } from './booking/AvailabilityGrid.jsx'
import { BookingForm } from './booking/BookingForm.jsx'
import { getAvailableSlots } from './booking/availability.js'
import { schedulesService } from '../api/schedulesService.js'
import { Alert } from './common/Alert.jsx'
import { Badge } from './common/Badge.jsx'
import { Button } from './common/Button.jsx'
import { Input } from './common/Input.jsx'
import { Modal } from './common/Modal.jsx'
import { AuthContext } from '../context/AuthContext.js'

afterEach(() => cleanup())

describe('common components', () => {
  it('communicates button loading and disabled states accessibly', () => {
    render(
      <Button isLoading loadingLabel="Saving booking">
        Save
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Saving booking' })
    expect(button.disabled).toBe(true)
    expect(button.getAttribute('aria-busy')).toBe('true')
  })

  it('associates input labels, hints and validation errors', () => {
    render(
      <Input
        error="Enter a valid email address."
        hint="We will only use this for your booking."
        label="Email"
        name="email"
        type="email"
      />,
    )

    const input = screen.getByRole('textbox', { name: 'Email' })
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-describedby')).toContain('email-hint')
    expect(input.getAttribute('aria-describedby')).toContain('email-error')
    expect(screen.getByText('Enter a valid email address.')).toBeTruthy()
  })

  it('renders status badges with their label text', () => {
    render(<Badge variant="success">Confirmed</Badge>)
    expect(screen.getByText('Confirmed').tagName).toBe('SPAN')
  })

  it('announces danger alerts as errors', () => {
    render(<Alert variant="danger">Unable to save.</Alert>)
    expect(screen.getByRole('alert').textContent).toContain('Unable to save.')
  })

  it('requests that the modal close when Escape is pressed', () => {
    const onClose = vi.fn()
    render(
      <>
        <button type="button">Open dialog</button>
        <Modal isOpen onClose={onClose} title="Choose a time">
          <Button>Continue</Button>
        </Modal>
      </>,
    )

    const dialog = screen.getByRole('dialog', { name: 'Choose a time' })
    expect(dialog).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('booking components', () => {
  it('builds UTC slots at service-duration intervals within open hours', () => {
    const slots = getAvailableSlots(
      [
        {
          availableDays: ['sunday'],
          isAvailable: true,
          timeSlots: [
            { startTime: '09:00', endTime: '11:00', isAvailable: true },
            { startTime: '13:00', endTime: '14:00', isAvailable: false },
          ],
        },
      ],
      '2032-04-04',
      60,
      Date.parse('2032-04-04T08:00:00.000Z'),
    )

    expect(slots.map((slot) => slot.label)).toEqual([
      '09:00–10:00 UTC',
      '10:00–11:00 UTC',
    ])
    expect(slots[0].startAt).toBe('2032-04-04T09:00:00.000Z')
  })

  it('lets a keyboard user select a time from the availability grid', () => {
    const onSelectSlot = vi.fn()
    render(
      <AvailabilityGrid
        date="2032-04-04"
        duration={60}
        onSelectSlot={onSelectSlot}
        schedules={[
          {
            availableDays: ['sunday'],
            timeSlots: [
              { startTime: '09:00', endTime: '10:00', isAvailable: true },
            ],
          },
        ]}
        selectedSlot={null}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: '09:00–10:00' }))
    expect(onSelectSlot).toHaveBeenCalledWith(
      expect.objectContaining({ startTime: '09:00' }),
    )
  })

  it('submits only backend booking fields after a customer chooses a slot', async () => {
    vi.spyOn(schedulesService, 'list').mockResolvedValue({
      items: [
        {
          availableDays: [
            'sunday',
            'monday',
            'tuesday',
            'wednesday',
            'thursday',
            'friday',
            'saturday',
          ],
          isAvailable: true,
          timeSlots: [
            { startTime: '09:00', endTime: '11:00', isAvailable: true },
          ],
        },
      ],
      pagination: null,
    })
    const onSubmit = vi.fn().mockResolvedValue({ _id: 'appointment-1' })
    const onSuccess = vi.fn()

    render(
      <AuthContext.Provider
        value={{
          isAuthenticated: true,
          isLoading: false,
          user: { _id: 'customer-1', role: 'customer' },
        }}
      >
        <BookingForm
          onSubmit={onSubmit}
          onSuccess={onSuccess}
          service={{
            _id: 'service-1',
            description: 'A focused consultation.',
            duration: 30,
            name: 'Consultation',
            price: 99,
            provider: 'provider-1',
          }}
        />
      </AuthContext.Provider>,
    )

    fireEvent.change(screen.getByLabelText(/Choose a date/), {
      target: { value: '2032-04-04' },
    })
    fireEvent.click(await screen.findByRole('button', { name: '09:00–09:30' }))
    fireEvent.change(screen.getByLabelText('Notes for the provider'), {
      target: { value: 'Please call on arrival.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Confirm booking' }))

    await vi.waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        notes: 'Please call on arrival.',
        serviceId: 'service-1',
        startAt: '2032-04-04T09:00:00.000Z',
      })
    })
    expect(onSuccess).toHaveBeenCalledWith({ _id: 'appointment-1' })
  })

  it('shows an accessible loading state for appointments', () => {
    render(<AppointmentList isLoading />)
    expect(
      screen.getByRole('status', { name: 'Loading your appointments' }),
    ).toBeTruthy()
  })

  it('shows a useful empty state when no appointments exist', () => {
    render(<AppointmentList appointments={[]} />)
    expect(screen.getByText('No appointments yet')).toBeTruthy()
  })
})

describe('route guards', () => {
  function renderRouteGuard(guard, auth, initialPath, fallbackPath) {
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route
              element={guard}
              path={initialPath}
            />
            <Route
              element={<p>{fallbackPath === '/login' ? 'Sign-in page' : 'Home page'}</p>}
              path={fallbackPath}
            />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )
  }

  it('redirects an unauthenticated visitor from a protected route', () => {
    renderRouteGuard(
      <ProtectedRoute>
        <p>Private content</p>
      </ProtectedRoute>,
      { isAuthenticated: false, isLoading: false, user: null },
      '/private',
      '/login',
    )

    expect(screen.getByText('Sign-in page')).toBeTruthy()
  })

  it('redirects a customer away from an admin route', () => {
    renderRouteGuard(
      <AdminRoute>
        <p>Admin content</p>
      </AdminRoute>,
      {
        isAuthenticated: true,
        isLoading: false,
        user: { role: 'customer' },
      },
      '/admin',
      '/',
    )

    expect(screen.getByText('Home page')).toBeTruthy()
  })

  it('closes the mobile sidebar when Escape is pressed', () => {
    const onClose = vi.fn()
    render(
      <MemoryRouter>
        <Sidebar isOpen onClose={onClose} />
      </MemoryRouter>,
    )

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
