import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.js";
import { ROLES } from "../../config/roles.js";
import useAuthModal from "../../hooks/useAuthModal.js";
import Logo from "../Logo.jsx";
import Button from "../ui/Button.jsx";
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

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-xl transition-all duration-300 ${
        scrolled
          ? "border-stone-200/80 bg-white/90 shadow-[0_10px_30px_-20px_rgba(28,25,23,0.35)]"
          : "border-stone-200/60 bg-white/80"
      }`}
    >
      <div className="mx-auto grid h-[72px] max-w-[1700px] grid-cols-[1fr_auto] items-center gap-4 px-5 sm:px-8 lg:grid-cols-[1fr_auto_1fr]">
        <div className="flex min-w-0 items-center">
          <Logo />
        </div>

        <nav
          className="hidden items-center gap-1 rounded-full border border-stone-200/80 bg-stone-50/80 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] lg:flex"
          aria-label="Main"
        >
          {links.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative inline-flex h-11 items-center rounded-full px-4 text-sm transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                  isActive
                    ? "bg-stone-900 font-medium text-white shadow-sm"
                    : "text-stone-600 hover:bg-white hover:text-stone-900 hover:shadow-sm"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {label}
                  {isActive && <span className="absolute bottom-1 left-1/2 h-0.5 w-3 -translate-x-1/2 rounded-full bg-amber-400" aria-hidden="true" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center justify-end gap-2">
          <div className="hidden items-center gap-2 md:flex">
            {loading ? (
              <div className="h-10 w-36 animate-pulse rounded-full bg-stone-200" aria-hidden="true" />
            ) : user ? (
              <UserMenu />
            ) : (
              <>
                <Button variant="ghost" onClick={() => openAuth("login")}>Log in</Button>
                <Button onClick={() => openAuth("register")}>Sign up</Button>
              </>
            )}
          </div>

          {user && (
            <div className="md:hidden">
              <UserMenu />
            </div>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="grid size-11 place-items-center rounded-full border border-stone-200 bg-white text-stone-800 shadow-sm transition hover:border-stone-300 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-amber-500 lg:hidden"
            aria-label="Open menu"
            aria-expanded={menuOpen}
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} links={links} onLogout={handleLogout} />
    </header>
  );
}
