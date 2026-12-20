import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { AxiosError } from 'axios'
import { apiClient } from '../src/api/apiClient.js'
import { ApiError } from '../src/api/apiError.js'
import { appointmentsService } from '../src/api/appointmentsService.js'
import { authService } from '../src/api/authService.js'
import { schedulesService } from '../src/api/schedulesService.js'
import { servicesService } from '../src/api/servicesService.js'
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from '../src/api/tokenStorage.js'

const originalAdapter = apiClient.defaults.adapter

beforeEach(() => {
  clearAccessToken()
})

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
  clearAccessToken()
})

function respondWith(data, status = 200) {
  apiClient.defaults.adapter = async (config) => ({
    config,
    data: {
      success: true,
      data,
      message: 'Request completed.',
    },
    headers: {},
    status,
    statusText: 'OK',
  })
}

test('service listing uses the API contract and returns items with pagination', async () => {
  const items = [{ _id: 'service-1', name: 'Consultation' }]
  const pagination = { page: 1, limit: 10, total: 1 }
  respondWith({ items, pagination })

  const result = await servicesService.list({ page: 1, limit: 10 })

  assert.deepEqual(result, { items, pagination })
})

test('registration and current-user calls use the backend auth routes', async () => {
  const requests = []
  apiClient.defaults.adapter = async (config) => {
    requests.push({
      method: config.method,
      url: config.url,
      authorization: config.headers.get('Authorization'),
      data: config.data ? JSON.parse(config.data) : undefined,
    })
    return {
      config,
      data: {
        success: true,
        data:
          config.url === '/auth/register'
            ? {
                user: { _id: 'user-1', role: 'customer' },
                token: 'registration.test.token',
              }
            : { _id: 'user-1', role: 'customer' },
      },
      headers: {},
      status: 201,
      statusText: 'Created',
    }
  }

  await authService.register({
    name: 'Taylor Customer',
    email: 'taylor@example.com',
    password: 'valid-customer-password',
  })
  const user = await authService.getCurrentUser()

  assert.equal(user._id, 'user-1')
  assert.deepEqual(requests, [
    {
      method: 'post',
      url: '/auth/register',
      authorization: undefined,
      data: {
        name: 'Taylor Customer',
        email: 'taylor@example.com',
        password: 'valid-customer-password',
      },
    },
    {
      method: 'get',
      url: '/auth/me',
      authorization: 'Bearer registration.test.token',
      data: undefined,
    },
  ])
})

test('login stores the token and protected requests attach it as a bearer token', async () => {
  const user = { _id: 'user-1', role: 'customer' }
  respondWith({ user, token: 'test.jwt.token' })

  const result = await authService.login({ email: 'user@example.com', password: 'pass' })
  assert.deepEqual(result, { user, token: 'test.jwt.token' })
  assert.equal(getAccessToken(), 'test.jwt.token')

  let authorization
  apiClient.defaults.adapter = async (config) => {
    authorization = config.headers.get('Authorization')
    return {
      config,
      data: { success: true, data: { items: [], pagination: null } },
      headers: {},
      status: 200,
      statusText: 'OK',
    }
  }

  await servicesService.list()
  assert.equal(authorization, 'Bearer test.jwt.token')
})

test('current-user requests without a token stay unauthenticated', async () => {
  let authorization
  apiClient.defaults.adapter = async (config) => {
    authorization = config.headers.get('Authorization')
    return {
      config,
      data: { success: true, data: { _id: 'user-1', role: 'customer' } },
      headers: {},
      status: 200,
      statusText: 'OK',
    }
  }

  const user = await authService.getCurrentUser()

  assert.equal(user._id, 'user-1')
  assert.equal(authorization, undefined)
})

test('access tokens are kept in session storage', () => {
  const previousWindow = globalThis.window
  const values = new Map()
  globalThis.window = {
    sessionStorage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key),
    },
  }

  try {
    setAccessToken('session.jwt.token')
    assert.equal(values.get('bookease.accessToken'), 'session.jwt.token')
    assert.equal(getAccessToken(), 'session.jwt.token')
    clearAccessToken()
    assert.equal(values.has('bookease.accessToken'), false)
  } finally {
    if (previousWindow === undefined) {
      delete globalThis.window
    } else {
      globalThis.window = previousWindow
    }
  }
})

test('malformed authentication responses are rejected without storing a token', async () => {
  for (const data of [
    { user: { _id: 'user-1', role: 'customer' } },
    { user: { _id: 'user-1', role: 'unknown' }, token: 'bad.role.token' },
    null,
  ]) {
    respondWith(data)

    await assert.rejects(authService.login({ email: 'user@example.com' }), {
      name: 'ApiError',
      status: 502,
    })
    assert.equal(getAccessToken(), null)
  }
})

test('current-user responses require a supported user role', async () => {
  respondWith({ _id: 'user-1', role: 'unknown' })
  setAccessToken('valid.jwt.token')

  await assert.rejects(authService.getCurrentUser(), {
    name: 'ApiError',
    status: 502,
  })
})

test('expired-token responses clear the session and become safe API errors', async () => {
  respondWith({ user: { _id: 'user-1', role: 'customer' }, token: 'expired.token' })
  await authService.login({ email: 'user@example.com', password: 'pass' })

  apiClient.defaults.adapter = async (config) => {
    const response = {
      config,
      data: { success: false, message: 'Token expired' },
      headers: {},
      status: 401,
      statusText: 'Unauthorized',
    }
    throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, response)
  }

  await assert.rejects(servicesService.list(), (error) => {
    assert.ok(error instanceof ApiError)
    assert.equal(error.status, 401)
    assert.equal(error.message, 'Token expired')
    return true
  })
  assert.equal(getAccessToken(), null)
})

test('schedule and appointment actions use only the implemented API routes', async () => {
  const requests = []
  apiClient.defaults.adapter = async (config) => {
    requests.push({ method: config.method, url: config.url })
    return {
      config,
      data: { success: true, data: { _id: 'record-1' } },
      headers: {},
      status: 200,
      statusText: 'OK',
    }
  }

  await schedulesService.create({ serviceId: 'service-1' })
  await schedulesService.update('schedule-1', { active: true })
  await appointmentsService.cancel('appointment-1')
  await appointmentsService.reschedule('appointment-1', {
    startAt: '2026-04-02T10:00:00Z',
  })

  assert.deepEqual(requests, [
    { method: 'post', url: '/schedules' },
    { method: 'patch', url: '/schedules/schedule-1' },
    { method: 'patch', url: '/appointments/appointment-1/cancel' },
    { method: 'patch', url: '/appointments/appointment-1/reschedule' },
  ])
})

test('all service, schedule, and appointment methods use their implemented routes', async () => {
  const requests = []
  apiClient.defaults.adapter = async (config) => {
    requests.push({ method: config.method, url: config.url })
    const isList =
      config.method === 'get' &&
      ['/services', '/schedules', '/appointments'].includes(config.url)

    return {
      config,
      data: {
        success: true,
        data: isList
          ? { items: [], pagination: { page: 1, totalPages: 0 } }
          : { _id: 'record-1' },
      },
      headers: {},
      status: 200,
      statusText: 'OK',
    }
  }

  await servicesService.list()
  await servicesService.getById('service-1')
  await servicesService.create({ name: 'Consultation' })
  await servicesService.update('service-1', { price: 25 })
  await servicesService.remove('service-1')
  await schedulesService.list()
  await schedulesService.create({ availableDays: ['monday'] })
  await schedulesService.update('schedule-1', { isAvailable: false })
  await schedulesService.remove('schedule-1')
  await appointmentsService.list()
  await appointmentsService.getById('appointment-1')
  await appointmentsService.create({
    serviceId: 'service-1',
    startAt: '2026-12-22T10:00:00.000Z',
  })
  await appointmentsService.cancel('appointment-1')
  await appointmentsService.reschedule('appointment-1', {
    startAt: '2026-12-23T10:00:00.000Z',
  })

  assert.deepEqual(requests, [
    { method: 'get', url: '/services' },
    { method: 'get', url: '/services/service-1' },
    { method: 'post', url: '/services' },
    { method: 'patch', url: '/services/service-1' },
    { method: 'delete', url: '/services/service-1' },
    { method: 'get', url: '/schedules' },
    { method: 'post', url: '/schedules' },
    { method: 'patch', url: '/schedules/schedule-1' },
    { method: 'delete', url: '/schedules/schedule-1' },
    { method: 'get', url: '/appointments' },
    { method: 'get', url: '/appointments/appointment-1' },
    { method: 'post', url: '/appointments' },
    { method: 'patch', url: '/appointments/appointment-1/cancel' },
    { method: 'patch', url: '/appointments/appointment-1/reschedule' },
  ])
})

test('authentication endpoints do not send an existing bearer token', async () => {
  setAccessToken('previous.token')
  let authorization
  apiClient.defaults.adapter = async (config) => {
    authorization = config.headers.get('Authorization')
    return {
      config,
      data: {
        success: true,
        data: {
          user: { _id: 'user-1', role: 'customer' },
          token: 'new.token',
        },
      },
      headers: {},
      status: 200,
      statusText: 'OK',
    }
  }

  await authService.login({ email: 'user@example.com', password: 'pass' })
  assert.equal(authorization, undefined)
})
