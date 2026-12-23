import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";

// Signing in used to be a popup (?auth=login). It is now a set of pages, opened with the same function:
//   const { openAuth } = useAuthModal();  openAuth("login")  /  openAuth("verify", { email })
// After signing in, the visitor comes back to the page they were on, or to `from` if it is given.
export const AUTH_PATHS = {
  login: "/login",
  register: "/register",
  verify: "/verify-email",
  forgot: "/forgot-password",
  reset: "/forgot-password",
};
const PAGES = Object.values(AUTH_PATHS);

export default function useAuthModal() {
  const location = useLocation();
  const navigate = useNavigate();

  const openAuth = useCallback(
    (view, state = {}) => {
      const onAuthPage = PAGES.includes(location.pathname);
      const from = onAuthPage ? location.state?.from : location.pathname + location.search;
      navigate(AUTH_PATHS[view], { state: { from, ...state } });
    },
    [location, navigate]
  );

  return { openAuth, authState: location.state || {} };
}
