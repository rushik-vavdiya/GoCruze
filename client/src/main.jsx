import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import AuthProvider from "./context/AuthProvider.jsx";
import WishlistProvider from "./context/WishlistProvider.jsx";
import App from "./App.jsx";
import "./index.css";
import { watchBrokenImages } from "./utils/brokenImages.js";

watchBrokenImages();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <WishlistProvider>
          <App />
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
