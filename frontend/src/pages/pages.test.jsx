import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { appointmentsService } from '../api/appointmentsService.js'
import { schedulesService } from '../api/schedulesService.js'
import { servicesService } from '../api/servicesService.js'
import { AuthContext } from '../context/AuthContext.js'
import { AdminSchedulesPage } from './admin/AdminSchedulesPage.jsx'
import { AdminServicesPage } from './admin/AdminServicesPage.jsx'
import { MyAppointmentsPage } from './customer/MyAppointmentsPage.jsx'
import { LoginPage } from './LoginPage.jsx'
import { RegisterPage } from './RegisterPage.jsx'
import { ServiceDetailPage } from './ServiceDetailPage.jsx'
import { ServicesPage } from './ServicesPage.jsx'

afterEach(() => cleanup())

function renderWithAuth(ui, auth, initialPath = '/') {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[initialPath]}>{ui}</MemoryRouter>
    </AuthContext.Provider>,
  )
}

function createAuth(overrides = {}) {
  return {
    clearError: vi.fn(),
    error: null,
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn(),
    logout: vi.fn(),
    register: vi.fn(),
    user: null,
    ...overrides,
  }
}

describe('authentication pages', () => {
  it('validates credentials and redirects after a successful login', async () => {
    const auth = createAuth({
      login: vi.fn().mockResolvedValue({ role: 'customer' }),
    })
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route element={<LoginPage />} path="/login" />
            <Route element={<p>Customer dashboard</p>} path="/dashboard" />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('Enter your email address.')).toBeTruthy()
    expect(auth.login).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText(/Email address/), {
      target: { value: 'customer@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/^Password/), {
      target: { value: 'correct horse battery staple' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Customer dashboard')).toBeTruthy()
    expect(auth.login).toHaveBeenCalledWith({
      email: 'customer@example.com',
      password: 'correct horse battery staple',
    })
  })

  it('requires matching registration passwords and sends only supported fields', async () => {
    const auth = createAuth({
      register: vi.fn().mockResolvedValue({ role: 'customer' }),
    })
    render(
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={['/register']}>
          <Routes>
            <Route element={<RegisterPage />} path="/register" />
            <Route element={<p>Customer dashboard</p>} path="/dashboard" />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    fireEvent.change(screen.getByLabelText(/Full name/), {
      target: { value: 'Jamie Example' },
    })
    fireEvent.change(screen.getByLabelText(/Email address/), {
      target: { value: 'jamie@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/^Password/), {
      target: { value: 'password-one' },
    })
    fireEvent.change(screen.getByLabelText(/Confirm password/), {
      target: { value: 'password-two' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('Passwords do not match.')).toBeTruthy()
    expect(auth.register).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText(/Confirm password/), {
      target: { value: 'password-one' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    await screen.findByText('Customer dashboard')
    expect(auth.register).toHaveBeenCalledWith({
      name: 'Jamie Example',
      email: 'jamie@example.com',
      password: 'password-one',
    })
  })
})

describe('public service pages', () => {
  it('applies only the supported service filters', async () => {
    vi.spyOn(servicesService, 'list').mockResolvedValue({
      items: [
        {
          _id: 'service-1',
          description: 'A focused consultation.',
          duration: 30,
          name: 'Consultation',
          price: 99,
        },
      ],
      pagination: { page: 1, totalPages: 1, totalItems: 1 },
    })
    renderWithAuth(<ServicesPage />, createAuth(), '/services')

    await screen.findByText('Consultation')
    fireEvent.change(screen.getByLabelText('Search'), {
      target: { value: 'consultation' },
    })
    fireEvent.change(screen.getByLabelText('Minimum price'), {
      target: { value: '50' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))

    await waitFor(() => {
      expect(servicesService.list).toHaveBeenLastCalledWith({
        search: 'consultation',
        minPrice: '50',
        page: 1,
        limit: 20,
      })
    })
  })

  it('loads a service detail using the existing detail endpoint', async () => {
    vi.spyOn(servicesService, 'getById').mockResolvedValue({
      _id: 'service-9',
      description: 'A detailed service description.',
      duration: 45,
      name: 'Wellness session',
      price: 120,
    })
    render(
      <AuthContext.Provider value={createAuth()}>
        <MemoryRouter initialEntries={['/services/service-9']}>
          <Routes>
            <Route element={<ServiceDetailPage />} path="/services/:serviceId" />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(await screen.findByText('Wellness session')).toBeTruthy()
    expect(screen.getByText('A detailed service description.')).toBeTruthy()
    expect(servicesService.getById).toHaveBeenCalledWith(
      'service-9',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
  })
})

describe('workspace management pages', () => {
  it('cancels a customer appointment through the existing API service', async () => {
    vi.spyOn(appointmentsService, 'list').mockResolvedValue({
      items: [
        {
          _id: 'appointment-1',
          customer: 'customer-1',
          service: 'service-1',
          startAt: '2032-04-04T09:00:00.000Z',
          status: 'confirmed',
        },
      ],
      pagination: { page: 1, totalPages: 1, totalItems: 1 },
    })
    vi.spyOn(appointmentsService, 'cancel').mockResolvedValue({
      _id: 'appointment-1',
      status: 'cancelled',
    })
    renderWithAuth(
      <MyAppointmentsPage />,
      createAuth({
        isAuthenticated: true,
        user: { _id: 'customer-1', role: 'customer' },
      }),
      '/appointments',
    )

    await screen.findByText('Booked service')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel appointment' }))

    await screen.findByText('Your appointment has been cancelled.')
    expect(appointmentsService.cancel).toHaveBeenCalledWith('appointment-1')
  })

  it('creates a service with numeric values and no client-supplied provider', async () => {
    vi.spyOn(servicesService, 'list').mockResolvedValue({
      items: [],
      pagination: { page: 1, totalPages: 1, totalItems: 0 },
    })
    vi.spyOn(servicesService, 'create').mockResolvedValue({
      _id: 'service-new',
    })
    renderWithAuth(
      <AdminServicesPage />,
      createAuth({
        isAuthenticated: true,
        user: { _id: 'admin-1', role: 'admin' },
      }),
      '/admin/services',
    )

    await screen.findByText('No active services')
    fireEvent.click(screen.getAllByRole('button', { name: 'Add service' })[0])
    fireEvent.change(screen.getByLabelText(/Service name/), {
      target: { value: 'Consultation' },
    })
    fireEvent.change(screen.getByLabelText(/Description/), {
      target: { value: 'A helpful consultation.' },
    })
    fireEvent.change(screen.getByLabelText(/Duration \(minutes\)/), {
      target: { value: '30' },
    })
    fireEvent.change(screen.getByLabelText(/Price/), {
      target: { value: '75.5' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create service' }))

    await screen.findByText('Service created.')
    expect(servicesService.create).toHaveBeenCalledWith({
      name: 'Consultation',
      description: 'A helpful consultation.',
      duration: 30,
      price: 75.5,
    })
  })

  it('creates a schedule without trusting a client-supplied provider', async () => {
    vi.spyOn(schedulesService, 'list').mockResolvedValue({
      items: [
        {
          _id: 'schedule-1',
          availableDays: ['monday'],
          isAvailable: true,
          provider: 'provider-1',
          timeSlots: [{ startTime: '09:00', endTime: '10:00', isAvailable: true }],
        },
      ],
      pagination: { page: 1, totalPages: 1, totalItems: 1 },
    })
    vi.spyOn(schedulesService, 'create').mockResolvedValue({
      _id: 'schedule-new',
    })
    renderWithAuth(
      <AdminSchedulesPage />,
      createAuth({
        isAuthenticated: true,
        user: { _id: 'admin-1', role: 'admin' },
      }),
      '/admin/schedules',
    )

    await screen.findByText('Provider: provider-1')
    fireEvent.click(screen.getByRole('button', { name: 'Add schedule' }))
    fireEvent.click(screen.getByLabelText('Tuesday'))
    fireEvent.change(screen.getByLabelText(/Slot 1 start/), {
      target: { value: '09:00' },
    })
    fireEvent.change(screen.getByLabelText(/Slot 1 end/), {
      target: { value: '11:00' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create schedule' }))

    await screen.findByText('Schedule created.')
    expect(schedulesService.create).toHaveBeenCalledWith({
      availableDays: ['tuesday'],
      timeSlots: [{ startTime: '09:00', endTime: '11:00', isAvailable: true }],
    })
  })
})
