  import { BrowserRouter, Routes, Route } from 'react-router-dom'
  import {
    Home, Ticket, Heart, Bell, User, Settings as SettingsIcon,
    LayoutDashboard, CalendarPlus, ListChecks, Users2, ScanLine, BarChart3,
    ShieldCheck, FolderKanban, FileBarChart, Settings2, UserCog,  Star,
  } from 'lucide-react'

  import { AuthProvider } from '@/context/AuthContext'
  import { ThemeProvider } from '@/context/ThemeContext'
  import { ToastProvider } from '@/context/ToastContext'
  import { BookingProvider } from '@/context/BookingContext'

  import PublicLayout from '@/components/layout/PublicLayout'
  import DashboardLayout from '@/components/layout/DashboardLayout'
  import ProtectedRoute from '@/components/common/ProtectedRoute'

  import Landing from '@/pages/Landing'
  import EventsList from '@/pages/EventsList'
  import EventDetails from '@/pages/EventDetails'
  import NotFound from '@/pages/NotFound'

  import Login from '@/pages/auth/Login'
  import Register from '@/pages/auth/Register'
  import ForgotPassword from '@/pages/auth/ForgotPassword'
  import VerifyOtp from '@/pages/auth/VerifyOtp'

  import SeatSelection from '@/pages/booking/SeatSelection'
  import Checkout from '@/pages/booking/Checkout'
  import PaymentSuccess from '@/pages/booking/PaymentSuccess'
  import PaymentFailed from '@/pages/booking/PaymentFailed'
  import TicketView from '@/pages/booking/TicketView'

  import AttendeeHome from '@/pages/attendee/AttendeeHome'
  import BookingHistory from '@/pages/attendee/BookingHistory'
  import Wishlist from '@/pages/attendee/Wishlist'
  import Notifications from '@/pages/attendee/Notifications'
  import Profile from '@/pages/attendee/Profile'
  import Settings from '@/pages/attendee/Settings'

  import OrganizerOverview from '@/pages/organizer/OrganizerOverview'
  import ManageEvents from '@/pages/organizer/ManageEvents'
  import EventForm from '@/pages/organizer/EventForm'
  import AttendeeList from '@/pages/organizer/AttendeeList'
  import TicketValidation from '@/pages/organizer/TicketValidation'
  import OrganizerAnalytics from '@/pages/organizer/OrganizerAnalytics'

  import AdminOverview from '@/pages/admin/AdminOverview'
  import ManageUsers from '@/pages/admin/ManageUsers'
  import ApproveEvents from '@/pages/admin/ApproveEvents'
  import FeaturedEvents from '@/pages/admin/FeaturedEvents'
  import ManageCategories from '@/pages/admin/ManageCategories'
  import Reports from '@/pages/admin/Reports'
  import SystemSettings from '@/pages/admin/SystemSettings'

  const attendeeNav = [
    { to: '/app', label: 'Home', icon: Home, end: true },
    { to: '/app/bookings', label: 'Booking History', icon: Ticket },
    { to: '/app/wishlist', label: 'Wishlist', icon: Heart },
    { to: '/app/notifications', label: 'Notifications', icon: Bell },
    { to: '/app/profile', label: 'Profile', icon: User },
    { to: '/app/settings', label: 'Settings', icon: SettingsIcon },
  ]

  const organizerNav = [
    { to: '/organizer', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/organizer/events', label: 'Manage Events', icon: ListChecks },
    { to: '/organizer/events/new', label: 'Create Event', icon: CalendarPlus },
    { to: '/organizer/attendees', label: 'Attendee List', icon: Users2 },
    { to: '/organizer/validate', label: 'Ticket Validation', icon: ScanLine },
    { to: '/organizer/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/organizer/profile', label: 'Profile', icon: User },
  ]

  const adminNav = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/users', label: 'Manage Users', icon: UserCog },
    { to: '/admin/events', label: 'Approve Events', icon: ShieldCheck },
    { to: '/admin/featured', label: 'Featured Events', icon: Star },
    { to: '/admin/categories', label: 'Categories', icon: FolderKanban },
    { to: '/admin/scanner', label: 'QR Scanner', icon: ScanLine },
    { to: '/admin/reports', label: 'Reports', icon: FileBarChart },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/admin/settings', label: 'System Settings', icon: Settings2 },
  ]

  export default function App() {
    return (
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BookingProvider>
              <BrowserRouter>
                <Routes>
                  {/* Public site */}
                  <Route element={<PublicLayout />}>
                    <Route path="/" element={<Landing />} />
                    <Route path="/events" element={<EventsList />} />
                    <Route path="/events/:id" element={<EventDetails />} />
                    <Route path="/events/:id/book" element={<SeatSelection />} />
                    <Route path="/events/:id/checkout" element={<Checkout />} />
                    <Route path="/events/:id/payment-success" element={<PaymentSuccess />} />
                    <Route path="/events/:id/payment-failed" element={<PaymentFailed />} />
                    <Route path="/events/:id/ticket" element={<TicketView />} />
                  </Route>

                  {/* Auth (no navbar/footer) */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/verify-otp" element={<VerifyOtp />} />

                  {/* Attendee dashboard */}
                  <Route element={<ProtectedRoute roles={['attendee', 'admin', 'organizer']} />}>
                    <Route element={<DashboardLayout navItems={attendeeNav} roleLabel="Attendee" />}>
                      <Route path="/app" element={<AttendeeHome />} />
                      <Route path="/app/bookings" element={<BookingHistory />} />
                      <Route path="/app/wishlist" element={<Wishlist />} />
                      <Route path="/app/notifications" element={<Notifications />} />
                      <Route path="/app/profile" element={<Profile />} />
                      <Route path="/app/settings" element={<Settings />} />
                    </Route>
                  </Route>

                  {/* Organizer dashboard */}
                  <Route element={<ProtectedRoute roles={['organizer']} />}>
                    <Route element={<DashboardLayout navItems={organizerNav} roleLabel="Organizer" />}>
                      <Route path="/organizer" element={<OrganizerOverview />} />
                      <Route path="/organizer/events" element={<ManageEvents />} />
                      <Route path="/organizer/events/new" element={<EventForm />} />
                      <Route path="/organizer/events/:id/edit" element={<EventForm />} />
                      <Route path="/organizer/attendees" element={<AttendeeList />} />
                      <Route path="/organizer/validate" element={<TicketValidation />} />
                      <Route path="/organizer/analytics" element={<OrganizerAnalytics />} />
                      <Route path="/organizer/profile" element={<Profile />} />
                    </Route>
                  </Route>

                  {/* Admin dashboard */}
                  <Route element={<ProtectedRoute roles={['admin']} />}>
                    <Route element={<DashboardLayout navItems={adminNav} roleLabel="Administrator" />}>
                      <Route path="/admin" element={<AdminOverview />} />
                      <Route path="/admin/users" element={<ManageUsers />} />
                      <Route path="/admin/events" element={<ApproveEvents />} />
                      <Route path="/admin/featured" element={<FeaturedEvents />} />
                      <Route path="/admin/categories" element={<ManageCategories />} />
                      <Route path="/admin/scanner" element={<TicketValidation />} />
                      <Route path="/admin/reports" element={<Reports />} />
                      <Route path="/admin/analytics" element={<OrganizerAnalytics />} />
                      <Route path="/admin/settings" element={<SystemSettings />} />
                    </Route>
                  </Route>

                  <Route path="*" element={<NotFound />} />
                </Routes>
              </BrowserRouter>
            </BookingProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    )
  }
