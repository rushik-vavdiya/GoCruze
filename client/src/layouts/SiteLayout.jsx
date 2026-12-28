import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/layout/Navbar.jsx";
import Footer from "../components/layout/Footer.jsx";
import { useAuth } from "../context/AuthContext.js";
import ScrollToTop from "../components/layout/ScrollToTop.jsx";
import { AUTH_PATHS } from "../hooks/useAuthModal.js";
import AskPush from "../notifications/AskPush.jsx";
import Intro from "../storefront/Intro.jsx";
import Chatbot from "../chatbot/Chatbot.jsx";
import "../styles/storefront.css";
import "../styles/storefront-extra.css";

// The game button is not needed for the first paint, so it loads after the page.
const loadGame = () => import("../components/game/GameWidget.jsx");
const GameWidget = lazy(loadGame);
const RatePrompt = lazy(() => import("../components/bookings/RatePrompt.jsx"));

// The game button stays away from the booking form at the top of the home page and from pages with forms.
function Floating({ pathname }) {
  const home = pathname === "/";
  const [past, setPast] = useState(false);
  useEffect(() => {
    if (!home) return;
    const look = () => setPast(window.scrollY > window.innerHeight);
    look();
    window.addEventListener("scroll", look, { passive: true });
    const t = setTimeout(() => loadGame().catch(() => {}), 5000);
    return () => { clearTimeout(t); window.removeEventListener("scroll", look); };
  }, [home]);
  if (home ? !past : /^\/(cars\/|login|register|forgot|verify|bookings|convoy|helicopter|contact|drive|messages|profile|trips\/)/.test(pathname)) return null;
  return <Suspense fallback={null}><GameWidget /></Suspense>;
}

const AUTH_PAGES = Object.values(AUTH_PATHS);

// Layout for every customer page. The storefront design only works inside .gc, so the admin panel is never affected.
export default function SiteLayout() {
  const { pathname, search, state } = useLocation();
  const { user } = useAuth();

  // Old links such as /?auth=login still work
  const params = new URLSearchParams(search), old = AUTH_PATHS[params.get("auth")];
  if (old) return <Navigate to={old} state={state} replace />;

  const auth = AUTH_PAGES.includes(pathname); // these pages bring their own small header and footer (AuthPage.jsx)

  return (
    <>
      <div className="gc">
        <ScrollToTop />
        <a className="skip" href="#main">Skip to content</a>
        {!auth && <Navbar />}
        <main id="main" className={pathname.startsWith("/cars/") ? undefined : "own"} key={pathname}>
          <Suspense fallback={<div className="page-wait" role="status" aria-label="Loading" />}>
            <Outlet />
          </Suspense>
        </main>
        {!auth && <Footer />}
        {!auth && <Intro />}
        {!auth && user && <Suspense fallback={null}><RatePrompt /></Suspense>}
      </div>
      <AskPush />
      <Chatbot />
      <Floating pathname={pathname} />
    </>
  );
}
