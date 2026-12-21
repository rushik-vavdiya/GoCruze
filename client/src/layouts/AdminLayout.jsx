import { useEffect, useState } from "react";
import { NavLink, Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, CarFront, CalendarDays, UserRound, FolderTree, MapPin, FileText, MessageSquare, Users, ArrowLeft, LogOut, Menu, X } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.js";
import LogoMark from "../components/LogoMark.jsx";
import { APP_NAME } from "../config/app.js";
import Avatar from "../components/Avatar.jsx";

const links = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/bookings", label: "Bookings", icon: CalendarDays },
  { to: "/admin/cars", label: "Cars", icon: CarFront },
  { to: "/admin/categories", label: "Categories", icon: FolderTree },
  { to: "/admin/drivers", label: "Drivers", icon: UserRound },
  { to: "/admin/locations", label: "Locations", icon: MapPin },
  { to: "/admin/documents", label: "Documents", icon: FileText },
  { to: "/admin/reviews", label: "Reviews", icon: MessageSquare },
  { to: "/admin/users", label: "Users", icon: Users },
];

function SidebarContent({ onLogout }) {
  const { user } = useAuth();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2.5 border-b border-stone-800 px-5">
        <LogoMark className="size-8" />
        <span className="text-sm font-semibold text-stone-50">{APP_NAME}</span>
        <span className="ml-auto rounded bg-stone-800 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-stone-400">
          Admin
        </span>
      </div>

      <nav className="flex-1 space-y-0.5 px-3 py-4" aria-label="Admin">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition lg:py-2 ${
                  isActive ? "bg-stone-800 text-stone-50" : "text-stone-400 hover:bg-stone-800/60 hover:text-stone-100"
                }`
              }
            >
              <Icon className="size-4" />
              {link.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-stone-800 p-3">
        <div className="flex items-center gap-3 px-2 py-2">
          <Avatar user={user} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-stone-100">{user.name}</p>
            <p className="truncate text-xs text-stone-500">{user.email}</p>
          </div>
        </div>
        <Link
          to="/"
          className="mt-1 flex items-center gap-3 rounded-md px-3 py-2 text-sm text-stone-400 transition hover:bg-stone-800/60 hover:text-stone-100"
        >
          <ArrowLeft className="size-4" />
          Back to site
        </Link>
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-stone-400 transition hover:bg-stone-800/60 hover:text-red-300"
        >
          <LogOut className="size-4" />
          Log out
        </button>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  async function handleLogout() {
    navigate("/", { replace: true });
    await logout();
    toast.success("Logged out");
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 bg-stone-900 lg:block">
        <SidebarContent onLogout={handleLogout} />
      </aside>

      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-stone-200 bg-white px-4 lg:hidden">
        <span className="text-sm font-semibold text-stone-900">{APP_NAME} Admin</span>
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="grid size-11 place-items-center rounded-md text-stone-600 hover:bg-stone-100"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </button>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-stone-950/40" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 animate-fade-in bg-stone-900">
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="absolute top-4 -right-11 rounded-md bg-white p-1.5 text-stone-700"
              aria-label="Close menu"
            >
              <X className="size-5" />
            </button>
            <SidebarContent onLogout={handleLogout} />
          </aside>
        </div>
      )}

      <main className="lg:pl-60">
        <div className="mx-auto max-w-[1700px] px-4 py-8 sm:px-8 sm:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
