import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getCustomers, updateCustomer, type Customer } from '../../lib/api'
import CustomerForm from './CustomerForm'

function CustomersPage() {
  const queryClient = useQueryClient()

  const customersQuery = useQuery({
    queryKey: ['customers'],
    queryFn: getCustomers,
  })

  // Archive / restore. Customers are never deleted: orders will refer to them.
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: Customer['status'] }) =>
      updateCustomer(id, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['customers'] }),
  })

  return (
    <section>
      <h1>Customers</h1>
      <CustomerForm />

      <h2>Customer list</h2>

      {customersQuery.isPending && <p>Loading customers…</p>}

      {customersQuery.isError && (
        <p role="alert">Could not load customers: {customersQuery.error.message}</p>
      )}

      {statusMutation.isError && (
        <p role="alert">Could not update customer: {statusMutation.error.message}</p>
      )}

      {customersQuery.isSuccess && customersQuery.data.length === 0 && (
        <p>No customers yet. Add your first customer above.</p>
      )}

      {customersQuery.isSuccess && customersQuery.data.length > 0 && (
        <table>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Phone</th>
              <th scope="col">Email</th>
              <th scope="col">Address</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {customersQuery.data.map((customer) => {
              const nextStatus = customer.status === 'active' ? 'archived' : 'active'
              const busy = statusMutation.isPending && statusMutation.variables?.id === customer.id
              return (
                <tr key={customer.id}>
                  <td>{customer.name}</td>
                  <td>{customer.phone}</td>
                  <td>{customer.email ?? '—'}</td>
                  <td>{customer.address ?? '—'}</td>
                  <td>{customer.status === 'active' ? 'Active' : 'Archived'}</td>
                  <td>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => statusMutation.mutate({ id: customer.id, status: nextStatus })}
                    >
                      {customer.status === 'active' ? 'Archive' : 'Restore'}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </section>
  )
}

export default CustomersPage
