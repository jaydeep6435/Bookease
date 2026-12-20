import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { Button } from './Button.jsx'

const focusableSelector =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function Modal({
  children,
  description,
  isOpen,
  onClose,
  title,
  size = 'md',
}) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    if (!isOpen) {
      return undefined
    }

    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose?.()
        return
      }

      if (event.key !== 'Tab' || !dialogRef.current) {
        return
      }

      const focusable = [
        ...dialogRef.current.querySelectorAll(focusableSelector),
      ].filter(
        (element) =>
          !element.closest('[hidden]') &&
          element.getAttribute('aria-hidden') !== 'true',
      )

      if (focusable.length === 0) {
        event.preventDefault()
        dialogRef.current.focus()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus()
      }
    }
  }, [isOpen, onClose])

  if (!isOpen || typeof document === 'undefined') {
    return null
  }

  const maxWidth = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
  }[size] ?? 'max-w-xl'

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.()
        }
      }}
    >
      <div
        aria-describedby={description ? descriptionId : undefined}
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : 'Dialog'}
        aria-modal="true"
        className={`my-auto w-full ${maxWidth} rounded-2xl bg-white shadow-2xl shadow-slate-950/20 outline-none`}
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        {title || onClose ? (
          <div className="flex items-start justify-between gap-5 border-b border-slate-100 px-5 py-4 sm:px-7 sm:py-5">
            <div className="min-w-0">
              {title ? (
                <h2
                  className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl"
                  id={titleId}
                >
                  {title}
                </h2>
              ) : null}
              {description ? (
                <p
                  className="mt-1 text-sm leading-6 text-slate-500"
                  id={descriptionId}
                >
                  {description}
                </p>
              ) : null}
            </div>
            {onClose ? (
              <Button
                aria-label="Close dialog"
                className="size-9 min-h-9 shrink-0 p-0"
                onClick={onClose}
                variant="ghost"
              >
                <X aria-hidden="true" className="size-4" />
              </Button>
            ) : null}
          </div>
        ) : null}
        <div className="px-5 py-5 sm:px-7 sm:py-6">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
