import { lazy, Suspense, useEffect } from "react";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import SiteLayout from "./layouts/SiteLayout.jsx";
import Home from "./pages/Home.jsx";
import { PageLoader } from "./components/Spinner.jsx";
import { ROLES } from "./config/roles.js";

// Pages load only when they are opened, so the first page downloads less code.
const NotFound = lazy(() => import("./pages/NotFound.jsx"));
const AdminLayout = lazy(() => import("./layouts/AdminLayout.jsx"));
const Profile = lazy(() => import("./pages/Profile.jsx"));
const CarDetail = lazy(() => import("./pages/CarDetail.jsx"));
const MyBookings = lazy(() => import("./pages/MyBookings.jsx"));
const BookingSuccess = lazy(() => import("./pages/BookingSuccess.jsx"));
const Locations = lazy(() => import("./pages/Locations.jsx"));
const MyMessages = lazy(() => import("./pages/MyMessages.jsx"));
const SavedCars = lazy(() => import("./pages/SavedCars.jsx"));
const Invoice = lazy(() => import("./pages/Invoice.jsx"));
const About = lazy(() => import("./pages/About.jsx"));
const Contact = lazy(() => import("./pages/Contact.jsx"));
const Helicopter = lazy(() => import("./pages/Helicopter.jsx"));
const Convoy = lazy(() => import("./pages/Convoy.jsx"));
const Trips = lazy(() => import("./pages/Trips.jsx"));
const TripDetail = lazy(() => import("./pages/TripDetail.jsx"));
const TripForm = lazy(() => import("./pages/admin/TripForm.jsx"));
const AdminTrips = lazy(() => import("./pages/admin/AdminTrips.jsx"));
const TripBookings = lazy(() => import("./pages/admin/TripBookings.jsx"));
const WeddingList = lazy(() => import("./pages/admin/WeddingList.jsx"));
const WeddingDetail = lazy(() => import("./pages/admin/WeddingDetail.jsx"));
const Faq = lazy(() => import("./pages/Faq.jsx"));
const DriverApply = lazy(() => import("./pages/DriverApply.jsx"));
const BrowseCars = lazy(() => import("./pages/BrowseCars.jsx"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers.jsx"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard.jsx"));
const CarList = lazy(() => import("./pages/admin/cars/CarList.jsx"));
const CarForm = lazy(() => import("./pages/admin/cars/CarForm.jsx"));
const LocationForm = lazy(() => import("./pages/admin/LocationForm.jsx"));
const CategoryForm = lazy(() => import("./pages/admin/CategoryForm.jsx"));
const LocationList = lazy(() => import("./pages/admin/LocationList.jsx"));
const DocumentList = lazy(() => import("./pages/admin/DocumentList.jsx"));
const BookingList = lazy(() => import("./pages/admin/BookingList.jsx"));
const DriverList = lazy(() => import("./pages/admin/DriverList.jsx"));
const CategoryList = lazy(() => import("./pages/admin/CategoryList.jsx"));
const DriverDetail = lazy(() => import("./pages/admin/DriverDetail.jsx"));
const TripMeterForm = lazy(() => import("./pages/admin/TripMeterForm.jsx"));
const RejectForm = lazy(() => import("./pages/admin/RejectForm.jsx"));
const BookingDetail = lazy(() => import("./pages/admin/BookingDetail.jsx"));
const ServicePages = lazy(() => import("./pages/admin/ServicePages.jsx"));
const MessageList = lazy(() => import("./pages/admin/MessageList.jsx"));
const SendNotification = lazy(() => import("./pages/admin/SendNotification.jsx"));
const ReviewList = lazy(() => import("./pages/admin/ReviewList.jsx"));
const Login = lazy(() => import("./pages/auth/Login.jsx"));
const Register = lazy(() => import("./pages/auth/Register.jsx"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword.jsx"));
const VerifyEmail = lazy(() => import("./pages/auth/VerifyEmail.jsx"));
const DriverLayout = lazy(() => import("./layouts/DriverLayout.jsx"));
const DriverToday = lazy(() => import("./pages/driver/Today.jsx"));
const DriverJobs = lazy(() => import("./pages/driver/Jobs.jsx"));
const DriverMyWork = lazy(() => import("./pages/driver/Work.jsx"));
const DriverMe = lazy(() => import("./pages/driver/Me.jsx"));
const DriverWork = lazy(() => import("./pages/admin/DriverWork.jsx"));
const DriverWorkDetail = lazy(() => import("./pages/admin/DriverWorkDetail.jsx"));
const AgreementList = lazy(() => import("./pages/admin/AgreementList.jsx"));
const AgreementDetail = lazy(() => import("./pages/admin/AgreementDetail.jsx"));
const AgreementRules = lazy(() => import("./pages/admin/AgreementRules.jsx"));
const MyAgreement = lazy(() => import("./pages/MyAgreement.jsx"));
const Overview = lazy(() => import("./pages/Overview.jsx"));
// new-page: imports (npm run new-page adds lines above this)

// Room around an account page that has no banner of its own
const Plain = () => <section className="wrap end plain-page"><Outlet /></section>;

// Sign-in, sign-up, verify and reset are pages. Old links with ?auth=login (register, verify, forgot, reset) are sent to them by SiteLayout.
export default function App() {
  // When the browser is idle, download the pages people open next, so clicks feel instant.
  useEffect(() => {
    if (navigator.connection?.saveData) return;
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
    let id = 0;
    const timer = setTimeout(() => {
      id = idle(() => {
        import("./pages/BrowseCars.jsx");
        import("./pages/CarDetail.jsx");
        import("./pages/Locations.jsx");
      });
    }, 2000);
    return () => { clearTimeout(timer); if (id) window.cancelIdleCallback ? window.cancelIdleCallback(id) : clearTimeout(id); };
  }, []);

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/cars" element={<BrowseCars />} />
          <Route path="/cars/:id" element={<CarDetail />} />
          <Route path="/locations" element={<Locations />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/helicopter" element={<Helicopter />} />
          <Route path="/convoy" element={<Convoy />} />
          <Route path="/trips" element={<Trips />} />
          <Route path="/trips/:id" element={<TripDetail />} />

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />

          {/* Everyone can read about driving with us. The form on it needs a signed-in customer or driver. */}
          <Route path="/drive" element={<DriverApply />} />

          {/* Any logged-in user */}
          <Route element={<ProtectedRoute />}>
            {/* The saved documents page is gone, old notifications still point to it */}
            <Route path="/documents" element={<Navigate to="/bookings" replace />} />
            <Route path="/bookings/:id/invoice" element={<Invoice />} />
            <Route path="/bookings/success" element={<BookingSuccess />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/bookings" element={<MyBookings />} />
            <Route path="/messages" element={<MyMessages />} />
            <Route path="/saved" element={<SavedCars />} />
            <Route element={<Plain />}>
              <Route path="/account" element={<Overview />} />
              <Route path="/bookings/:id/agreement" element={<MyAgreement />} />
            </Route>
          </Route>

          {/* Customers and drivers only */}
          <Route element={<ProtectedRoute roles={[ROLES.USER, ROLES.DRIVER]} />}>
            {/* new-page: routes (npm run new-page adds lines above this) */}
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Driver panel: jobs, clock in and out, attendance and salary */}
        <Route element={<ProtectedRoute roles={[ROLES.DRIVER]} />}>
          <Route path="/driver" element={<DriverLayout />}>
            <Route index element={<DriverToday />} />
            <Route path="jobs" element={<DriverJobs />} />
            <Route path="work" element={<DriverMyWork />} />
            <Route path="me" element={<DriverMe />} />
          </Route>
        </Route>

        {/* Admin dashboard: its own layout with a sidebar */}
        <Route element={<ProtectedRoute roles={[ROLES.ADMIN]} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="cars" element={<CarList />} />
            <Route path="cars/new" element={<CarForm />} />
            <Route path="cars/:id/edit" element={<CarForm />} />
            <Route path="locations" element={<LocationList />} />
            <Route path="locations/new" element={<LocationForm />} />
            <Route path="locations/:id/edit" element={<LocationForm />} />
            <Route path="bookings" element={<BookingList />} />
            <Route path="bookings/:id" element={<BookingDetail />} />
            <Route path="bookings/:id/meter/:mode" element={<TripMeterForm />} />
            <Route path="agreements" element={<AgreementList />} />
            <Route path="agreements/rules" element={<AgreementRules />} />
            <Route path="agreements/:id" element={<AgreementDetail />} />
            <Route path="drivers" element={<DriverList />} />
            <Route path="drivers/:id" element={<DriverDetail />} />
            <Route path="driver-work" element={<DriverWork />} />
            <Route path="driver-work/:id" element={<DriverWorkDetail />} />
            <Route path="drivers/:id/reject" element={<RejectForm kind="driver" />} />
            <Route path="categories" element={<CategoryList />} />
            <Route path="categories/new" element={<CategoryForm />} />
            <Route path="categories/:id/edit" element={<CategoryForm />} />
            <Route path="documents" element={<DocumentList />} />
            <Route path="documents/:id/reject" element={<RejectForm kind="document" />} />
            <Route path="reviews" element={<ReviewList />} />
            <Route path="send-notification" element={<SendNotification />} />
            <Route path="messages" element={<MessageList />} />
            <Route path="services" element={<ServicePages />} />
            <Route path="trip-bookings" element={<TripBookings />} />
            <Route path="weddings" element={<WeddingList />} />
            <Route path="weddings/:id" element={<WeddingDetail />} />
            <Route path="trips" element={<AdminTrips />} />
            <Route path="trips/new" element={<TripForm />} />
            <Route path="trips/:id/edit" element={<TripForm />} />
            <Route path="users" element={<AdminUsers />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
