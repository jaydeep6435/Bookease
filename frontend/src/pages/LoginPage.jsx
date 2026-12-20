import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Alert, Button, Input } from '../components/common/index.js'
import { useAuth } from '../hooks/useAuth.js'
import { AuthPageFrame } from './AuthPageFrame.jsx'

function validateLogin(values) {
  const errors = {}
  if (!values.email.trim()) {
    errors.email = 'Enter your email address.'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Enter a valid email address.'
  }
  if (!values.password) {
    errors.password = 'Enter your password.'
  }
  return errors
}

export function LoginPage() {
  const { clearError, isLoading, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [values, setValues] = useState({ email: '', password: '' })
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
    const nextErrors = validateLogin(values)
    setErrors(nextErrors)
    setRequestError('')
    clearError()
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    try {
      const user = await login({
        email: values.email.trim(),
        password: values.password,
      })
      const destination =
        location.state?.from?.pathname ??
        (user.role === 'admin' ? '/admin' : '/dashboard')
      navigate(destination, { replace: true })
    } catch (error) {
      setRequestError(error.message || 'Sign in failed. Please try again.')
    }
  }

  return (
    <AuthPageFrame
      footer={
        <>
          New to BookEase?{' '}
          <Link className="font-semibold text-indigo-700 hover:text-indigo-900" to="/register">
            Create an account
          </Link>
        </>
      }
      subtitle="Sign in to manage your appointments and bookings."
      title="Welcome back"
    >
      <form className="grid gap-4" noValidate onSubmit={submit}>
        {requestError ? (
          <Alert title="Sign in unsuccessful" variant="danger">
            {requestError}
          </Alert>
        ) : null}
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
          autoComplete="current-password"
          error={errors.password}
          label="Password"
          name="password"
          onChange={updateValue}
          required
          type="password"
          value={values.password}
        />
        <Button
          className="mt-2 w-full"
          isLoading={isLoading}
          loadingLabel="Signing in"
          type="submit"
        >
          Sign in
        </Button>
      </form>
    </AuthPageFrame>
  )
}
