import { Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/layout/Navbar.jsx";
import Footer from "../components/layout/Footer.jsx";
import ScrollToTop from "../components/layout/ScrollToTop.jsx";
import AuthModal from "../components/auth/AuthModal.jsx";
import HelicopterFab from "../components/layout/HelicopterFab.jsx";
import { lazy, Suspense } from "react";

// The game button is not needed for the first paint, so it loads after the page.
const GameWidget = lazy(() => import("../components/game/GameWidget.jsx"));

// Layout for every public page: navbar, page content with a fade on route change, footer and login popup.
export default function SiteLayout() {
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-stone-900 px-4 py-2 text-sm text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <Navbar />

      <main id="main-content" key={pathname} className="flex-1 animate-page-in">
        <Outlet />
      </main>

      <Footer />
      <AuthModal />
      <HelicopterFab />
      <Suspense fallback={null}>
        <GameWidget />
      </Suspense>
    </div>
  );
}
