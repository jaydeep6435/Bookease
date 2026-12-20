import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Button, Input } from '../components/common/index.js'
import { useAuth } from '../hooks/useAuth.js'
import { AuthPageFrame } from './AuthPageFrame.jsx'

function validateRegistration(values) {
  const errors = {}
  if (values.name.trim().length < 2) {
    errors.name = 'Enter your name (at least 2 characters).'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Enter a valid email address.'
  }
  if (values.password.length < 8) {
    errors.password = 'Use a password with at least 8 characters.'
  }
  if (values.password !== values.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.'
  }
  if (values.phone.trim() && (values.phone.trim().length < 7 || values.phone.trim().length > 32)) {
    errors.phone = 'Enter a phone number between 7 and 32 characters.'
  }
  return errors
}

export function RegisterPage() {
  const { clearError, isLoading, register } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState({})
  const [requestError, setRequestError] = useState('')

  const updateValue = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
    setErrors((current) => ({ ...current, [event.target.name]: '' }))
    setRequestError('')
    clearError()
  }

  const submit = async (event) => {
    event.preventDefault()
    const nextErrors = validateRegistration(values)
    setErrors(nextErrors)
    setRequestError('')
    clearError()
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    const userDetails = {
      name: values.name.trim(),
      email: values.email.trim(),
      password: values.password,
      ...(values.phone.trim() ? { phone: values.phone.trim() } : {}),
    }

    try {
      const user = await register(userDetails)
      navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true })
    } catch (error) {
      setRequestError(error.message || 'Registration failed. Please try again.')
    }
  }

  return (
    <AuthPageFrame
      footer={
        <>
          Already have an account?{' '}
          <Link className="font-semibold text-indigo-700 hover:text-indigo-900" to="/login">
            Sign in
          </Link>
        </>
      }
      subtitle="Create a customer account to book and keep track of appointments."
      title="Create your account"
    >
      <form className="grid gap-4" noValidate onSubmit={submit}>
        {requestError ? (
          <Alert title="Registration unsuccessful" variant="danger">
            {requestError}
          </Alert>
        ) : null}
        <Input
          autoComplete="name"
          error={errors.name}
          label="Full name"
          maxLength={80}
          name="name"
          onChange={updateValue}
          required
          value={values.name}
        />
        <Input
          autoComplete="email"
          error={errors.email}
          label="Email address"
          name="email"
          onChange={updateValue}
          required
          type="email"
          value={values.email}
        />
        <Input
          autoComplete="tel"
          error={errors.phone}
          label="Phone number (optional)"
          maxLength={32}
          name="phone"
          onChange={updateValue}
          type="tel"
          value={values.phone}
        />
        <Input
          autoComplete="new-password"
          error={errors.password}
          hint="Use at least 8 characters."
          label="Password"
          maxLength={128}
          name="password"
          onChange={updateValue}
          required
          type="password"
          value={values.password}
        />
        <Input
          autoComplete="new-password"
          error={errors.confirmPassword}
          label="Confirm password"
          name="confirmPassword"
          onChange={updateValue}
          required
          type="password"
          value={values.confirmPassword}
        />
        <Button
          className="mt-2 w-full"
          isLoading={isLoading}
          loadingLabel="Creating account"
          type="submit"
        >
          Create account
        </Button>
      </form>
    </AuthPageFrame>
  )
}
