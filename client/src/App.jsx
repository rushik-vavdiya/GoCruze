import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import SiteLayout from "./layouts/SiteLayout.jsx";
import AdminLayout from "./layouts/AdminLayout.jsx";
import Home from "./pages/Home.jsx";
import Profile from "./pages/Profile.jsx";
import CarDetail from "./pages/CarDetail.jsx";
import MyBookings from "./pages/MyBookings.jsx";
import BookingSuccess from "./pages/BookingSuccess.jsx";
import About from "./pages/About.jsx";
import Contact from "./pages/Contact.jsx";
import Faq from "./pages/Faq.jsx";
import DriverApply from "./pages/DriverApply.jsx";
import BrowseCars from "./pages/BrowseCars.jsx";
import AdminUsers from "./pages/admin/AdminUsers.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import CarList from "./pages/admin/cars/CarList.jsx";
import CarForm from "./pages/admin/cars/CarForm.jsx";
import LocationList from "./pages/admin/LocationList.jsx";
import DocumentList from "./pages/admin/DocumentList.jsx";
import BookingList from "./pages/admin/BookingList.jsx";
import DriverList from "./pages/admin/DriverList.jsx";
import CategoryList from "./pages/admin/CategoryList.jsx";
import ReviewList from "./pages/admin/ReviewList.jsx";
import NotFound from "./pages/NotFound.jsx";
import { ROLES } from "./config/roles.js";
// new-page: imports (npm run new-page adds lines above this)

// Login, sign-up, verify, forgot and reset are a popup, not pages:
// any URL with ?auth=login (register, verify, forgot, reset) opens it.
export default function App() {
  return (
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
  );
}
