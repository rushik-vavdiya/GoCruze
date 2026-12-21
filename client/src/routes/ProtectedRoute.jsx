import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth, homeForRole } from "../context/AuthContext.js";
import { PageLoader } from "../components/Spinner.jsx";

// <ProtectedRoute roles={[ROLES.ADMIN]} /> — logged-in users with one of these roles.
// Logged-out visitors go to the home page with the login popup open,
// and come back here after logging in.
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/?auth=login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeForRole(user.role)} replace />;

  return <Outlet />;
}
