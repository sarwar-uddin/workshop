// Add-customer form. Plain controlled inputs like ProductForm; when item 11
// brings React Hook Form + Zod, both forms move to it together.

import { useState, type FormEvent, type ReactNode } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiError, createCustomer } from '../../lib/api'

const emptyForm = { name: '', phone: '', email: '', address: '', notes: '' }
type FormValues = typeof emptyForm
type FieldName = keyof FormValues

function CustomerForm() {
  const [values, setValues] = useState<FormValues>(emptyForm)
  const [addedName, setAddedName] = useState('')
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: createCustomer,
    onSuccess: async (customer) => {
      setAddedName(customer.name)
      setValues(emptyForm)
      await queryClient.invalidateQueries({ queryKey: ['customers'] })
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAddedName('')
    // Empty optional fields go as "": the API stores them as NULL.
    mutation.mutate(values)
  }

  function update(field: FieldName) {
    return (event: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [field]: event.target.value }))
  }

  const error = mutation.error
  const details = error instanceof ApiError ? error.details : []
  // Show each API field error next to its input; anything else goes on top.
  const fieldError = (field: FieldName) => details.find((d) => d.path === field)?.message
  const otherErrors = details.filter((d) => !(d.path in emptyForm))

  return (
    <section>
      <h2>Add customer</h2>

      <form onSubmit={handleSubmit} noValidate>
        <Field label="Name" error={fieldError('name')}>
          <input type="text" value={values.name} onChange={update('name')} required />
        </Field>
        <Field label="Phone" error={fieldError('phone')}>
          <input type="tel" value={values.phone} onChange={update('phone')} placeholder="01712-345678" required />
        </Field>
        <Field label="Email (optional)" error={fieldError('email')}>
          <input type="email" value={values.email} onChange={update('email')} />
        </Field>
        <Field label="Address (optional)" error={fieldError('address')}>
          <input type="text" value={values.address} onChange={update('address')} />
        </Field>
        <Field label="Notes (optional)" error={fieldError('notes')}>
          <textarea value={values.notes} onChange={update('notes')} rows={2} />
        </Field>

        <button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Adding…' : 'Add customer'}
        </button>
      </form>

      {addedName && <p>Added: {addedName}</p>}

      {error && (details.length === 0 || otherErrors.length > 0) && (
        <div role="alert">
          <p>Error: {error.message}</p>
          {otherErrors.map((d) => (
            <p key={d.path + d.message}>{d.message}</p>
          ))}
        </div>
      )}
    </section>
  )
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label>
        {label} {children}
      </label>
      {error && <span role="alert"> {error}</span>}
    </div>
  )
}

export default CustomerForm
