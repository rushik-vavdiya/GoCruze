import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import SiteLayout from "./layouts/SiteLayout.jsx";
import Home from "./pages/Home.jsx";
import { PageLoader } from "./components/Spinner.jsx";
import { ROLES } from "./config/roles.js";

// Pages load only when they are opened, so the first page downloads less code.
const AdminLayout = lazy(() => import("./layouts/AdminLayout.jsx"));
const Profile = lazy(() => import("./pages/Profile.jsx"));
const CarDetail = lazy(() => import("./pages/CarDetail.jsx"));
const MyBookings = lazy(() => import("./pages/MyBookings.jsx"));
const BookingSuccess = lazy(() => import("./pages/BookingSuccess.jsx"));
const About = lazy(() => import("./pages/About.jsx"));
const Contact = lazy(() => import("./pages/Contact.jsx"));
const Faq = lazy(() => import("./pages/Faq.jsx"));
const DriverApply = lazy(() => import("./pages/DriverApply.jsx"));
const BrowseCars = lazy(() => import("./pages/BrowseCars.jsx"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers.jsx"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard.jsx"));
const CarList = lazy(() => import("./pages/admin/cars/CarList.jsx"));
const CarForm = lazy(() => import("./pages/admin/cars/CarForm.jsx"));
const LocationList = lazy(() => import("./pages/admin/LocationList.jsx"));
const DocumentList = lazy(() => import("./pages/admin/DocumentList.jsx"));
const BookingList = lazy(() => import("./pages/admin/BookingList.jsx"));
const DriverList = lazy(() => import("./pages/admin/DriverList.jsx"));
const CategoryList = lazy(() => import("./pages/admin/CategoryList.jsx"));
const ReviewList = lazy(() => import("./pages/admin/ReviewList.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));
// new-page: imports (npm run new-page adds lines above this)

// Login, sign-up, verify, forgot and reset are a popup, not pages:
// any URL with ?auth=login (register, verify, forgot, reset) opens it.
export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/cars" element={<BrowseCars />} />
          <Route path="/cars/:id" element={<CarDetail />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/faq" element={<Faq />} />

          {/* Old page links still work: they open the popup */}
          <Route path="/login" element={<Navigate to="/?auth=login" replace />} />
          <Route path="/register" element={<Navigate to="/?auth=register" replace />} />
          <Route path="/forgot-password" element={<Navigate to="/?auth=forgot" replace />} />
          <Route path="/verify-email" element={<Navigate to="/?auth=verify" replace />} />

          {/* Any logged-in user */}
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<Profile />} />
            <Route path="/bookings" element={<MyBookings />} />
            <Route path="/bookings/success" element={<BookingSuccess />} />
          </Route>

          {/* Customers and drivers can apply; admins cannot */}
          <Route element={<ProtectedRoute roles={[ROLES.USER, ROLES.DRIVER]} />}>
            <Route path="/drive" element={<DriverApply />} />
            {/* new-page: routes (npm run new-page adds lines above this) */}
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Admin dashboard: its own layout with a sidebar */}
        <Route element={<ProtectedRoute roles={[ROLES.ADMIN]} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="cars" element={<CarList />} />
            <Route path="cars/new" element={<CarForm />} />
            <Route path="cars/:id/edit" element={<CarForm />} />
            <Route path="locations" element={<LocationList />} />
            <Route path="bookings" element={<BookingList />} />
            <Route path="drivers" element={<DriverList />} />
            <Route path="categories" element={<CategoryList />} />
            <Route path="documents" element={<DocumentList />} />
            <Route path="reviews" element={<ReviewList />} />
            <Route path="users" element={<AdminUsers />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
