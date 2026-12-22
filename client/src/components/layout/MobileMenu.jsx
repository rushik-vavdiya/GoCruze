import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { NavLink, Link } from "react-router-dom";
import { FileText, CalendarDays, Heart, LayoutDashboard, LogOut, User, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext.js";
import { ROLES } from "../../config/roles.js";
import useAuthModal from "../../hooks/useAuthModal.js";
import Logo from "../Logo.jsx";
import Avatar from "../Avatar.jsx";
import Button from "../ui/Button.jsx";

const FOCUSABLE = 'a[href], button:not([disabled])';

// Slide-in menu for small screens. `open`, `onClose`, `links` (main links) and `onLogout`.
export default function MobileMenu({ open, onClose, links, onLogout }) {
  const { user } = useAuth();
  const { openAuth } = useAuthModal();
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector("button")?.focus();

    const onKey = (event) => {
      if (event.key === "Escape") closeRef.current();
      if (event.key !== "Tab" || !panelRef.current) return;
      const items = [...panelRef.current.querySelectorAll(FOCUSABLE)];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const accountLinks = user
    ? [
        { to: "/profile", label: "Profile", icon: User },
        { to: "/bookings", label: "My bookings", icon: CalendarDays },
    { to: "/saved", label: "Saved cars", icon: Heart },
    { to: "/documents", label: "My documents", icon: FileText },
        ...(user.role === ROLES.ADMIN ? [{ to: "/admin", label: "Admin dashboard", icon: LayoutDashboard }] : []),
      ]
    : [];

  const itemClass = ({ isActive }) =>
    `flex min-h-12 items-center gap-3 rounded-xl px-4 text-[15px] transition ${
      isActive ? "bg-stone-900 font-medium text-white shadow-sm" : "text-stone-700 hover:bg-stone-100"
    }`;

  function openLogin(view) {
    onClose();
    openAuth(view);
  }

  return createPortal(
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="absolute inset-0 animate-fade-in bg-stone-950/40 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className="absolute inset-y-0 right-0 flex w-[min(21rem,88vw)] animate-slide-in flex-col rounded-l-3xl bg-white shadow-2xl"
      >
        <div className="flex h-16 items-center justify-between border-b border-stone-200 px-5">
          <Logo />
          <button
            type="button"
            onClick={onClose}
            className="grid size-11 place-items-center rounded-lg text-stone-600 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-amber-500"
            aria-label="Close menu"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Mobile">
          {links.map(({ to, label, end }) => (
            <NavLink key={to} to={to} end={end} onClick={onClose} className={itemClass}>
              {label}
            </NavLink>
          ))}

          {user && (
            <>
              <p className="px-4 pt-5 pb-2 text-xs font-medium tracking-[0.14em] text-stone-400 uppercase">Your account</p>
              {accountLinks.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} onClick={onClose} className={itemClass}>
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
            </>
          )}
        </nav>

        <div className="border-t border-stone-200 p-4">
          {user ? (
            <div className="space-y-3">
              <Link to="/profile" onClick={onClose} className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-3 transition hover:border-stone-300">
                <Avatar user={user} size="md" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-stone-900">{user.name}</span>
                  <span className="block truncate text-xs text-stone-500">{user.email}</span>
                </span>
              </Link>
              <Button
                variant="secondary"
                className="w-full"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
              >
                <LogOut className="size-4" aria-hidden="true" />
                Log out
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => openLogin("login")}>Log in</Button>
              <Button onClick={() => openLogin("register")}>Sign up</Button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
