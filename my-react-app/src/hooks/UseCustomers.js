import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { customerApi } from '../api/customerApi'
import toast from 'react-hot-toast'

export const useCustomers = (params = {}) =>
  useQuery({ queryKey: ['customers', params], queryFn: () => customerApi.getAll(params) })

export const useCustomerSummary = () =>
  useQuery({ queryKey: ['customer-summary'], queryFn: customerApi.getSummary, staleTime: 60_000 })

export const useCreateCustomer = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: customerApi.create,
    onSuccess: () => { toast.success('Customer created'); qc.invalidateQueries({ queryKey: ['customers'] }) },
  })
}

export const useUpdateCustomer = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => customerApi.update(id, data),
    onSuccess: () => { toast.success('Customer updated'); qc.invalidateQueries({ queryKey: ['customers'] }) },
  })
}

export const useDeleteCustomer = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: customerApi.delete,
    onSuccess: () => { toast.success('Customer deleted'); qc.invalidateQueries({ queryKey: ['customers'] }) },
    onError: (e) => toast.error(e.response?.data?.message || 'Cannot delete customer'),
  })
}
EOF

cat > /home/claude/caterpro/frontend/src/hooks/useEvents.js << 'EOF'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { eventApi } from '../api/eventApi'
import toast from 'react-hot-toast'

export const useEvents = (params = {}) =>
  useQuery({ queryKey: ['events', params], queryFn: () => eventApi.getAll(params) })

export const useEventSummary = (customerId) =>
  useQuery({ queryKey: ['event-summary', customerId], queryFn: () => eventApi.getSummary(customerId), staleTime: 30_000 })

export const useUpcomingEvents = (limit = 5) =>
  useQuery({ queryKey: ['upcoming-events', limit], queryFn: () => eventApi.getUpcoming(limit) })

export const useCreateEvent = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: eventApi.create,
    onSuccess: () => { toast.success('Event created'); qc.invalidateQueries({ queryKey: ['events'] }) },
  })
}

export const useUpdateEvent = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => eventApi.update(id, data),
    onSuccess: () => { toast.success('Event updated'); qc.invalidateQueries({ queryKey: ['events'] }) },
  })
}

export const useDeleteEvent = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: eventApi.delete,
    onSuccess: () => { toast.success('Event deleted'); qc.invalidateQueries({ queryKey: ['events'] }) },
    onError: (e) => toast.error(e.response?.data?.message || 'Cannot delete event'),
  })
}
EOF

cat > /home/claude/caterpro/frontend/src/hooks/useInvoices.js << 'EOF'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { invoiceApi } from '../api/invoiceApi'
import toast from 'react-hot-toast'

export const useInvoices = (params = {}) =>
  useQuery({ queryKey: ['invoices', params], queryFn: () => invoiceApi.getAll(params) })

export const useInvoiceStats = () =>
  useQuery({ queryKey: ['inv-stats'], queryFn: invoiceApi.getStats })

export const useCreateInvoice = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: invoiceApi.create,
    onSuccess: () => { toast.success('Invoice created'); qc.invalidateQueries({ queryKey: ['invoices'] }) },
  })
}

export const useMarkPaid = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => invoiceApi.markPaid(id, data),
    onSuccess: () => { toast.success('Invoice marked paid ✓ — Revenue recorded in Accounts'); qc.invalidateQueries({ queryKey: ['invoices'] }) },
  })
}

export const usePartialPayment = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }) => invoiceApi.partialPayment(id, data),
    onSuccess: () => { toast.success('Payment recorded'); qc.invalidateQueries({ queryKey: ['invoices'] }) },
  })
}

export const useDeleteInvoice = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: invoiceApi.delete,
    onSuccess: () => { toast.success('Invoice deleted'); qc.invalidateQueries({ queryKey: ['invoices'] }) },
  })
}
EOF

cat > /home/claude/caterpro/frontend/src/hooks/useAttendance.js << 'EOF'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { attendanceApi } from '../api/attendanceApi'
import toast from 'react-hot-toast'

export const useDailyAttendance = (date) =>
  useQuery({ queryKey: ['daily-att', date], queryFn: () => attendanceApi.getDaily(date) })

export const useMonthlyAttendance = (year, month) =>
  useQuery({ queryKey: ['monthly-att', year, month], queryFn: () => attendanceApi.getMonthly(year, month) })

export const useMarkAttendance = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: attendanceApi.mark,
    onSuccess: () => { toast.success('Attendance marked'); qc.invalidateQueries({ queryKey: ['daily-att'] }) },
  })
}

export const useBulkMarkPresent = (date) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => attendanceApi.bulkPresent(data),
    onSuccess: (data) => { toast.success(`${data.markedCount} staff marked present`); qc.invalidateQueries({ queryKey: ['daily-att'] }) },
  })
}