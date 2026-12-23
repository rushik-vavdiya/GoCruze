import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, CarFront, CalendarDays, UserRound, FolderTree, MapPin, FileText,
  MessageSquare, Users, Plane, Compass, ArrowUpRight, LogOut, Menu, X, Inbox, Star,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.js";
import LogoMark from "../components/LogoMark.jsx";
import { APP_NAME } from "../config/app.js";
import Avatar from "../components/Avatar.jsx";
import * as messageApi from "../api/message.api.js";
import * as tripApi from "../api/trip.api.js";

const groups = [
  {
    title: "Overview",
    links: [{ to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true }],
  },
  {
    title: "Rentals",
    links: [
      { to: "/admin/bookings", label: "Bookings", icon: CalendarDays },
      { to: "/admin/cars", label: "Cars", icon: CarFront },
      { to: "/admin/categories", label: "Categories", icon: FolderTree },
      { to: "/admin/locations", label: "Locations", icon: MapPin },
      { to: "/admin/services", label: "Wedding services", icon: Plane },
      { to: "/admin/trips", label: "Trips", icon: Compass, badge: "trips" },
    ],
  },
  {
    title: "People",
    links: [
      { to: "/admin/users", label: "Users", icon: Users },
      { to: "/admin/drivers", label: "Drivers", icon: UserRound },
      { to: "/admin/documents", label: "Documents", icon: FileText },
    ],
  },
  {
    title: "Feedback",
    links: [
      { to: "/admin/messages", label: "Messages", icon: Inbox, badge: "messages" },
      { to: "/admin/reviews", label: "Reviews", icon: Star },
    ],
  },
];

function SidebarContent({ onLogout, badges }) {
  const { user } = useAuth();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-18 items-center gap-3 px-6">
        <LogoMark className="size-9" />
        <div className="leading-tight">
          <p className="text-[15px] font-semibold text-white">{APP_NAME}</p>
          <p className="text-xs tracking-[0.14em] text-amber-400 uppercase">Admin</p>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Admin">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="px-3 text-xs font-medium tracking-[0.14em] text-stone-500 uppercase">{group.title}</p>
            <div className="mt-2 space-y-0.5">
              {group.links.map(({ to, label, icon: Icon, end, badge }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition lg:py-2 ${
                      isActive ? "bg-amber-400 text-stone-900 shadow-sm" : "text-stone-400 hover:bg-white/5 hover:text-white"
                    }`
                  }
                >
                  <Icon className="size-[18px]" aria-hidden="true" />
                  {label}
                  {badge && badges[badge] > 0 && (
                    <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-red-500 px-1.5 text-xs font-semibold text-white">{badges[badge]}</span>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="m-4 rounded-2xl bg-white/5 p-3">
        <div className="flex items-center gap-3">
          <Avatar user={user} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">{user.name}</p>
            <p className="truncate text-xs text-stone-500">{user.email}</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link to="/" className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-white/5 py-2 text-xs font-medium text-stone-300 transition hover:bg-white/10 hover:text-white">
            View site <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
          <button type="button" onClick={onLogout} className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-white/5 py-2 text-xs font-medium text-stone-300 transition hover:bg-white/10 hover:text-red-300">
            <LogOut className="size-3.5" aria-hidden="true" /> Log out
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [badges, setBadges] = useState({ messages: 0, trips: 0 });

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Unread message count for the sidebar. Refreshes when you change page.
  const lastBadgeAt = useRef(0);
  useEffect(() => {
    if (sessionStorage.getItem("gc-no-messages") === "1") return;
    if (Date.now() - lastBadgeAt.current < 30000) return;
    lastBadgeAt.current = Date.now();
    messageApi
      .getMessageStats()
      .then((stats) => setBadges((b) => ({ ...b, messages: stats.new })))
      .catch((err) => {
        if (err?.response?.status === 404) sessionStorage.setItem("gc-no-messages", "1");
      });
  }, [location.pathname]);

  // Trip bookings waiting for a confirm
  useEffect(() => {
    tripApi.getTripStats().then((stats) => setBadges((b) => ({ ...b, trips: stats.pending }))).catch(() => {});
  }, [location.pathname]);

  async function handleLogout() {
    navigate("/", { replace: true });
    await logout();
    toast.success("Logged out");
  }

  return (
    <div className="min-h-screen bg-stone-100">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-stone-950 lg:block">
        <SidebarContent onLogout={handleLogout} badges={badges} />
      </aside>

      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-stone-200 bg-white/90 px-4 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2.5">
          <LogoMark className="size-7" />
          <span className="text-sm font-semibold text-stone-900">{APP_NAME} Admin</span>
        </div>
        <button type="button" onClick={() => setMenuOpen(true)} className="relative grid size-11 place-items-center rounded-xl text-stone-600 hover:bg-stone-100" aria-label="Open menu">
          <Menu className="size-5" />
          {badges.messages > 0 && <span className="absolute top-2.5 right-2.5 size-2 rounded-full bg-red-500" />}
        </button>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-stone-950/50" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 animate-fade-in bg-stone-950">
            <button type="button" onClick={() => setMenuOpen(false)} className="absolute top-3 -right-14 grid size-11 place-items-center rounded-full bg-white text-stone-700" aria-label="Close menu">
              <X className="size-5" />
            </button>
            <SidebarContent onLogout={handleLogout} badges={badges} />
          </aside>
        </div>
      )}

      <main className="lg:pl-64">
        <div className="mx-auto max-w-[1500px] px-4 py-8 sm:px-8 sm:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

