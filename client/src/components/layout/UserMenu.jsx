import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FileText, CalendarDays, Heart, ChevronDown, LayoutDashboard, LogOut, User } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.js";
import { ROLES } from "../../config/roles.js";
import Avatar from "../Avatar.jsx";
import RoleBadge from "../RoleBadge.jsx";

// Dropdown for a logged-in user: Profile, My bookings, Admin (admins only) and Log out.
export default function UserMenu({ dark = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const items = [
    { to: "/profile", label: "Profile", icon: User },
    { to: "/bookings", label: "My bookings", icon: CalendarDays },
    { to: "/saved", label: "Saved cars", icon: Heart },
    { to: "/documents", label: "My documents", icon: FileText },
  ];
  if (user.role === ROLES.ADMIN) items.push({ to: "/admin", label: "Admin", icon: LayoutDashboard });

  useEffect(() => {
    const onClick = (event) => !ref.current?.contains(event.target) && setOpen(false);
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => setOpen(false), [location.pathname]);

  // Go home first, otherwise a protected page would open the login popup
  async function handleLogout() {
    setOpen(false);
    navigate("/", { replace: true });
    await logout();
    toast.success("Logged out");
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={`flex min-h-11 items-center gap-2.5 rounded-full border py-1 pr-3 pl-1 shadow-sm transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
          dark
            ? open ? "border-white/30 bg-white/15" : "border-white/15 bg-white/5 hover:border-white/30 hover:bg-white/10"
            : open ? "border-stone-300 bg-stone-50" : "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50 hover:shadow"
        }`}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account menu for ${user.name}`}
      >
        <Avatar user={user} size="sm" className="ring-2 ring-amber-100" />
        <span className={`hidden max-w-28 truncate text-sm font-medium sm:block ${dark ? "text-white" : "text-stone-800"}`}>{user.name.split(" ")[0]}</span>
        <ChevronDown className={`size-4 transition-transform duration-200 ${dark ? "text-white/60" : "text-stone-400"} ${open ? `rotate-180 ${dark ? "text-white" : "text-stone-700"}` : ""}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-3 w-72 animate-pop-in overflow-hidden rounded-2xl border border-stone-200/80 bg-white p-1.5 shadow-[0_20px_50px_-16px_rgba(28,25,23,0.28)]"
        >
          <div className="flex items-center gap-3 rounded-xl bg-stone-50 px-3.5 py-3.5">
            <Avatar user={user} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-stone-900">{user.name}</p>
              <p className="truncate text-xs text-stone-500">{user.email}</p>
              <div className="mt-1">
                <RoleBadge role={user.role} />
              </div>
            </div>
          </div>
          <div className="mt-1.5 space-y-0.5">
          {items.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              role="menuitem"
              className="group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-stone-700 transition hover:bg-stone-50 hover:text-stone-900 focus-visible:bg-stone-50 focus-visible:outline-none"
            >
              <span className="grid size-8 place-items-center rounded-lg bg-stone-100 text-stone-500 transition group-hover:bg-amber-100 group-hover:text-amber-700">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              {label}
            </Link>
          ))}
          </div>
          <div className="my-1.5 border-t border-stone-100" />
          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            className="group flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-stone-700 transition hover:bg-red-50 hover:text-red-700 focus-visible:bg-red-50 focus-visible:outline-none"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-stone-100 text-stone-500 transition group-hover:bg-red-100 group-hover:text-red-700">
              <LogOut className="size-4" aria-hidden="true" />
            </span>
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
