import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { CarFront, Clock, Menu, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.js";
import { ROLES } from "../../config/roles.js";
import useAuthModal from "../../hooks/useAuthModal.js";
import Logo from "../Logo.jsx";
import UserMenu from "./UserMenu.jsx";
import MobileMenu from "./MobileMenu.jsx";

// Sticky top navigation for the public website, with a slide-in menu on mobile.
export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const { openAuth } = useAuthModal();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Admins cannot apply as drivers, so that link is hidden for them
  const links = [
    { to: "/", label: "Home", end: true },
    { to: "/cars", label: "Cars" },
    { to: "/locations", label: "Locations" },
    { to: "/helicopter", label: "Helicopter" },
    { to: "/convoy", label: "Convoy" },
    ...(user?.role === ROLES.ADMIN ? [] : [{ to: "/drive", label: "Drive with us" }]),
    { to: "/about", label: "About" },
    { to: "/faq", label: "FAQ" },
    { to: "/contact", label: "Contact" },
  ];

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function handleLogout() {
    navigate("/", { replace: true });
    await logout();
    toast.success("Logged out");
  }

  const ghostDark = "inline-flex h-11 items-center rounded-full px-4 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400";

  return (
    <>
      {/* Thin promise strip: scrolls away, the header below stays */}
      <div className="hidden bg-amber-400 text-stone-900 md:block">
        <div className="mx-auto flex h-8 max-w-[1700px] items-center justify-between px-5 text-xs font-medium sm:px-8">
          <p className="flex items-center gap-2"><ShieldCheck className="size-3.5" aria-hidden="true" />Free cancellation · Insurance included · No hidden fees</p>
          <p className="flex items-center gap-2"><Clock className="size-3.5" aria-hidden="true" />Open daily, 7 am – 10 pm</p>
        </div>
      </div>

      <header
        className={`sticky top-0 z-30 border-b text-white backdrop-blur-xl transition-all duration-300 ${
          scrolled
            ? "border-white/10 bg-stone-950/95 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.6)]"
            : "border-white/5 bg-stone-950/90"
        }`}
      >
        <div className="mx-auto grid h-[72px] max-w-[1700px] grid-cols-[1fr_auto] items-center gap-4 px-5 sm:px-8 lg:grid-cols-[1fr_auto_1fr]">
          <div className="flex min-w-0 items-center">
            <Logo light />
          </div>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {links.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `group relative inline-flex h-11 items-center px-3.5 text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                    isActive ? "font-semibold text-white" : "text-white/65 hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {label}
                    <span
                      className={`absolute inset-x-3.5 bottom-1.5 h-0.5 origin-left rounded-full bg-amber-400 transition-transform duration-300 ${
                        isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-50"
                      }`}
                      aria-hidden="true"
                    />
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center justify-end gap-2">
            <Link
              to="/cars"
              className="hidden h-11 items-center gap-2 whitespace-nowrap rounded-full bg-amber-400 px-5 text-sm font-semibold text-stone-900 shadow-[0_6px_20px_-6px_rgba(251,191,36,0.6)] transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 md:inline-flex"
            >
              <CarFront className="size-4" aria-hidden="true" />
              Book a car
            </Link>

            <div className="hidden items-center gap-1 md:flex">
              {loading ? (
                <div className="h-10 w-36 animate-pulse rounded-full bg-white/10" aria-hidden="true" />
              ) : user ? (
                <UserMenu dark />
              ) : (
                <>
                  <button type="button" onClick={() => openAuth("login")} className={ghostDark}>Log in</button>
                  <button type="button" onClick={() => openAuth("register")} className="inline-flex h-11 items-center rounded-full border border-white/25 px-4 text-sm font-medium text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400">Sign up</button>
                </>
              )}
            </div>

            {user && (
              <div className="md:hidden">
                <UserMenu dark />
              </div>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="grid size-11 place-items-center rounded-full border border-white/20 bg-white/5 text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-amber-400 lg:hidden"
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} links={links} onLogout={handleLogout} />
      </header>
    </>
  );
}
