// Small helpers used at the Prisma <-> JSON API boundary.
//
// The frontend and JWT payloads speak lowercase roles ('admin' | 'organizer' |
// 'attendee'), a `price` field, and hyphenated status strings ('sold-out'),
// matching the original in-memory store's shapes. Prisma's schema uses an
// uppercase Role enum, `ticketPrice` as a Decimal, and a single EventStatus
// enum (no separate reviewStatus), so every route converts at the edges
// instead of changing the API contract the frontend already relies on.

export function toDbRole(role) {
  return (role || 'attendee').toUpperCase()
}

export function fromDbRole(role) {
  return (role || 'ATTENDEE').toLowerCase()
}

// Frontend status strings <-> Prisma EventStatus enum.
// 'pending' and 'rejected' cover what the old store called reviewStatus.
const STATUS_TO_DB = {
  pending: 'PENDING',
  upcoming: 'UPCOMING',
  ongoing: 'ONGOING',
  completed: 'COMPLETED',
  rejected: 'REJECTED',
  'sold-out': 'SOLD_OUT',
}
const STATUS_FROM_DB = Object.fromEntries(Object.entries(STATUS_TO_DB).map(([k, v]) => [v, k]))

export function toDbEventStatus(status) {
  return STATUS_TO_DB[status] || 'PENDING'
}

export function fromDbEventStatus(status) {
  return STATUS_FROM_DB[status] || 'pending'
}

export function serializeUser(user) {
  if (!user) return user
  const { password, ...safe } = user
  return { ...safe, role: fromDbRole(safe.role) }
}

export function serializeEvent(event) {
  if (!event) return event
  const { organizer, category, ticketPrice, status, ...rest } = event
  return {
    ...rest,
    price: ticketPrice != null ? Number(ticketPrice) : ticketPrice,
    status: fromDbEventStatus(status),
    organizer: organizer ? { id: organizer.id, name: organizer.name, avatar: organizer.avatar } : undefined,
    category: category?.name ?? category,
  }
}

export function serializeBooking(booking) {
  if (!booking) return booking
  const { event, user, tickets, totalAmount, status, ...rest } = booking
  return {
    ...rest,
    totalAmount: totalAmount != null ? Number(totalAmount) : totalAmount,
    status: status ? status.toLowerCase() : status,
    event: event ? serializeEvent(event) : undefined,
    user: user ? serializeUser(user) : undefined,
    tickets: tickets || undefined,
  }
}
