import { useEffect, useState } from "react";
import { AuthContext } from "./AuthContext.js";
import { knownAnonymous, refreshSession, setAccessToken, setAuthHandlers } from "../api/client.js";
import * as authApi from "../api/auth.api.js";
import { disconnect } from "../notifications/push.js";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true until we know if a session exists

  useEffect(() => {
    setAuthHandlers({ sessionEnd: () => setUser(null), userChange: setUser });

    // On page load: if the refresh cookie is still valid, log in silently.
    // Known visitors without a session skip the call, so the page does not wait for it.
    if (knownAnonymous()) {
      setLoading(false);
      return;
    }
    // With a weak signal the first try can fail: wait a little and try again before showing the sign-in page
    const enter = (left) => refreshSession().catch((error) => {
      if (error?.response?.status === 401 || !left) return;
      return new Promise((next) => setTimeout(next, 2000)).then(() => enter(left - 1));
    });
    enter(2).finally(() => setLoading(false));
  }, []);

  // Called after login and after email verification
  const startSession = ({ user, accessToken }) => {
    setAccessToken(accessToken);
    setUser(user);
    return user;
  };

  const value = {
    user,
    loading,
    login: async (email, password) => startSession(await authApi.loginUser({ email, password })),
    verifyEmail: async (email, otp) => startSession(await authApi.verifyEmail({ email, otp })),
    logout: async () => {
      await disconnect().catch(() => {}); // no more push on this device for this account
      await authApi.logoutUser().catch(() => {});
      localStorage.setItem("gc-anon", "1");
      setAccessToken(null);
      setUser(null);
    },
    logoutAll: async () => {
      await disconnect().catch(() => {});
      await authApi.logoutAllDevices();
      setAccessToken(null);
      setUser(null);
    },
    // After a password change the server sends a fresh access token
    updateSession: ({ user: nextUser, accessToken }) => {
      if (accessToken) setAccessToken(accessToken);
      if (nextUser) setUser(nextUser);
    },
    clearSession: () => {
      setAccessToken(null);
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
