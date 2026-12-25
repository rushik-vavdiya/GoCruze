import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import AuthProvider from "./context/AuthProvider.jsx";
import WishlistProvider from "./context/WishlistProvider.jsx";
import NotificationProvider from "./notifications/NotificationProvider.jsx";
import App from "./App.jsx";
import "./index.css";
import { watchBrokenImages } from "./utils/brokenImages.js";

watchBrokenImages();

// After a new version is deployed, a tab that was already open asks for page files that are gone.
// Load the new version once instead of showing an empty page.
window.addEventListener("vite:preloadError", (event) => {
  const last = Number(sessionStorage.getItem("gc-reloaded") || 0);
  if (Date.now() - last < 10000) return;
  sessionStorage.setItem("gc-reloaded", String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <WishlistProvider>
          <NotificationProvider>
            <App />
          </NotificationProvider>
        </WishlistProvider>
        <Toaster
          position="bottom-center"
          toastOptions={{
            className: "text-sm",
            style: { background: "#1c1917", color: "#fafaf9", borderRadius: "8px", padding: "10px 14px" },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
