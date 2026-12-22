import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, CarFront, ChevronRight, FileText, Inbox, MapPin, Plus, UserRound,
} from "lucide-react";
import toast from "react-hot-toast";
import * as authApi from "../../api/auth.api.js";
import { useAuth } from "../../context/AuthContext.js";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import { AreaChart, BarChart, Donut, Gauge, Heatmap, compactRupees, rupees } from "../../components/admin/charts.jsx";
import { PageLoader } from "../../components/Spinner.jsx";
import { getErrorMessage } from "../../utils/errors.js";
import { imageUrl } from "../../utils/image.js";


const tile = "min-w-0 rounded-[28px] border border-stone-200/70 bg-white p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)]";
const day = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

function TileHead({ title, note, to, cta = "View all" }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-stone-900">{title}</h2>
        {note && <p className="mt-0.5 text-xs text-stone-500">{note}</p>}
      </div>
      {to && <Link to={to} className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-stone-100 px-4 text-xs font-medium text-stone-700 sm:min-h-8 sm:px-3 transition hover:bg-stone-200">{cta} <ArrowRight className="size-3" aria-hidden="true" /></Link>}
    </div>
  );
}

function Delta({ value }) {
  if (value === null || value === undefined) return null;
  const up = value >= 0;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold ${up ? "bg-emerald-400/15 text-emerald-300" : "bg-red-400/15 text-red-300"}`}>
      {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{Math.abs(value)}%
    </span>
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [cars, setCars] = useState([]);
  const [userStats, setUserStats] = useState(null);
  const [pendingDrivers, setPendingDrivers] = useState([]);
  const [pendingDocuments, setPendingDocuments] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [messages, setMessages] = useState({ items: [], total: 0 });
  const [range, setRange] = useState("30");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const apply = (d) => {
      setCars(d.cars || []);
      setUserStats(d.userStats || null);
      setPendingDrivers(new Array(d.pendingDrivers || 0));
      setPendingDocuments(new Array(d.pendingDocuments || 0));
      setBookings(d.bookings || []);
      if (d.messages) setMessages(d.messages);
    };

    // Show the last dashboard at once, then refresh it quietly (stale-while-revalidate)
    try {
      const old = JSON.parse(sessionStorage.getItem("gc-admin-dashboard"));
      if (old) { apply(old); setLoading(false); }
    } catch { /* ignore */ }

    authApi.getAdminDashboard()
      .catch(() => authApi.getAdminDashboard()) // one retry (the server may be waking up)
      .then((d) => {
        if (!alive) return;
        apply(d);
        try { sessionStorage.setItem("gc-admin-dashboard", JSON.stringify(d)); } catch { /* too big: skip */ }
      })
      .catch((error) => { if (alive) toast.error(getErrorMessage(error)); })
      .finally(() => { if (alive) setLoading(false); });

    return () => { alive = false; };
  }, []);

  if (loading) return <PageLoader />;

  // ---- Numbers (worked out in the browser from all bookings) ----
  const counted = bookings.filter((b) => b.status !== "cancelled");
  const money = (b) => b.finalPaise ?? b.estimatedPaise ?? 0;
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const today = startOfDay(new Date());
  const monthStart = (o) => new Date(today.getFullYear(), today.getMonth() + o, 1);
  const inMonth = (list, o) => list.filter((b) => { const t = new Date(b.createdAt); return t >= monthStart(o) && t < monthStart(o + 1); });
  const sum = (list) => list.reduce((t, b) => t + money(b), 0);
  const change = (now, before) => (before ? Math.round(((now - before) / before) * 100) : null);
  const countCars = (st) => cars.filter((c) => c.status === st).length;

  const revenueNow = sum(inMonth(counted, 0));
  const revenuePrev = sum(inMonth(counted, -1));
  const bookingsNow = inMonth(bookings, 0).length;
  const bookingsPrev = inMonth(bookings, -1).length;
  const average = counted.length ? Math.round(sum(counted) / counted.length) : 0;
  const upcoming = bookings.filter((b) => b.status === "confirmed" && startOfDay(new Date(b.startDate)) >= today).length;

  const days = Number(range);
  const trend = Array.from({ length: days }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (days - 1 - i));
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    const value = counted.filter((b) => { const t = new Date(b.createdAt); return t >= d && t < next; }).reduce((t, b) => t + money(b), 0);
    return { label: day(d), value };
  });
  const trendTotal = trend.reduce((t, d) => t + d.value, 0);

  const months = Array.from({ length: 6 }, (_, i) => ({ label: monthStart(i - 5).toLocaleDateString("en-IN", { month: "short" }), value: sum(inMonth(counted, i - 5)) }));

  // 12 weeks of booking activity, weeks start on Monday
  const weeks = 12;
  const first = new Date(today);
  first.setDate(first.getDate() - ((today.getDay() + 6) % 7) - (weeks - 1) * 7);
  const heat = Array.from({ length: weeks * 7 }, (_, i) => {
    const d = new Date(first);
    d.setDate(d.getDate() + i);
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    const value = bookings.filter((b) => { const t = new Date(b.createdAt); return t >= d && t < next; }).length;
    return { label: day(d), value, blank: d > today };
  });
  const heatTotal = heat.reduce((t, d) => t + d.value, 0);

  // Cars out on the road today
  const dayKey = (d) => new Date(d).toISOString().slice(0, 10);
  const todayKey = dayKey(new Date(today.getTime() - today.getTimezoneOffset() * 60000));
  const onRoad = new Set(bookings.filter((b) => b.status === "confirmed" && dayKey(b.startDate) <= todayKey && dayKey(b.endDate) >= todayKey).map((b) => String(b.carId?._id || b.carId))).size;
  const utilisation = cars.length ? Math.round((onRoad / cars.length) * 100) : 0;

  const statusCount = (st) => bookings.filter((b) => b.status === st).length;

  const byCar = {};
  counted.forEach((b) => {
    const key = b.carId?.displayName || "Removed car";
    byCar[key] = byCar[key] || { count: 0, paise: 0, image: b.carId?.images?.[0]?.url, plate: b.carId?.registration };
    byCar[key].count += 1;
    byCar[key].paise += money(b);
  });
  const topCars = Object.entries(byCar).sort((a, b) => b[1].count - a[1].count).slice(0, 4);
  const topMax = Math.max(...topCars.map(([, v]) => v.count), 1);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const attention = [
    { icon: Inbox, label: "New messages", count: messages.total, to: "/admin/messages?status=new" },
    { icon: UserRound, label: "Driver applications", count: pendingDrivers.length, to: "/admin/drivers?verification=pending" },
    { icon: FileText, label: "Documents to review", count: pendingDocuments.length, to: "/admin/documents?status=pending" },
    { icon: CalendarDays, label: "Upcoming pickups", count: upcoming, to: "/admin/bookings?status=confirmed" },
  ];

  return (
    <div className="space-y-5">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[32px] bg-stone-950 text-white">
        <div className="pointer-events-none absolute -top-40 -right-32 size-[34rem] rounded-full bg-amber-400/20 blur-[100px]" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-52 -left-24 size-[28rem] rounded-full bg-orange-500/10 blur-[100px]" aria-hidden="true" />
        <div className="relative grid gap-8 p-6 sm:p-10 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] xl:gap-14">
          <div className="flex flex-col">
            <p className="text-xs font-medium tracking-[0.18em] text-amber-400 uppercase">
              {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <h1 className="mt-4 font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">{greeting}, {user?.name?.split(" ")[0] || "there"}.</h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-stone-400">
              {upcoming} {upcoming === 1 ? "pickup is" : "pickups are"} coming up and {attention[0].count + attention[1].count + attention[2].count} {attention[0].count + attention[1].count + attention[2].count === 1 ? "item needs" : "items need"} your attention.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <Link to="/admin/cars/new" className="inline-flex h-11 items-center gap-2 rounded-full bg-amber-400 px-5 text-sm font-medium text-stone-900 transition hover:bg-amber-300"><Plus className="size-4" />Add car</Link>
              <Link to="/admin/bookings" className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-medium text-white transition hover:bg-white/15">Bookings</Link>
              <Link to="/admin/messages" className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-medium text-white transition hover:bg-white/15">Inbox{messages.total > 0 && <span className="rounded-full bg-red-500 px-1.5 text-xs">{messages.total}</span>}</Link>
            </div>

            <dl className="mt-auto grid grid-cols-3 gap-4 border-t border-white/10 pt-6 sm:mt-10">
              {[
                ["This month", compactRupees(revenueNow), change(revenueNow, revenuePrev)],
                ["Bookings", bookingsNow, change(bookingsNow, bookingsPrev)],
                ["Avg. booking", compactRupees(average), null],
              ].map(([label, value, delta]) => (
                <div key={label}>
                  <dt className="text-xs text-stone-500">{label}</dt>
                  <dd className="mt-1 font-display text-2xl sm:text-3xl">{value}</dd>
                  <div className="mt-1.5 h-5"><Delta value={delta} /></div>
                </div>
              ))}
            </dl>
          </div>

          <div className="min-w-0 rounded-3xl bg-white/[0.04] p-5 ring-1 ring-white/10 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm text-stone-400">Revenue · last {days} days</p>
                <p className="mt-1 font-display text-4xl break-words sm:text-5xl">{rupees(trendTotal)}</p>
              </div>
              <div className="flex rounded-full bg-white/10 p-1" role="group" aria-label="Time range">
                {["7", "30", "90"].map((r) => (
                  <button key={r} type="button" onClick={() => setRange(r)} aria-pressed={range === r} className={`min-h-11 rounded-full px-4 text-xs font-medium transition sm:min-h-8 ${range === r ? "bg-amber-400 text-stone-900" : "text-stone-300 hover:text-white"}`}>{r}d</button>
                ))}
              </div>
            </div>
            <div className="mt-6"><AreaChart dark height={230} data={trend} format={(v, axis) => (axis ? compactRupees(v) : rupees(v))} /></div>
          </div>
        </div>
      </section>

      {/* Bento row 1 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className={`${tile} lg:col-span-4`}>
          <TileHead title="Fleet on the road" note="Cars booked today" to="/admin/cars" cta="Fleet" />
          <Gauge value={utilisation} label="Fleet utilisation" sub={`${onRoad} of ${cars.length} cars out`} />
          <dl className="mt-6 grid grid-cols-4 gap-2 border-t border-stone-100 pt-5 text-center">
            {[["available", "Ready", "bg-emerald-500"], ["maintenance", "Service", "bg-amber-500"], ["unavailable", "Off", "bg-stone-400"], ["retired", "Retired", "bg-red-500"]].map(([k, l, c]) => (
              <div key={k}>
                <dd className="font-display text-2xl text-stone-900">{countCars(k)}</dd>
                <dt className="mt-0.5 flex items-center justify-center gap-1 text-xs text-stone-500"><span className={`size-1.5 rounded-full ${c}`} />{l}</dt>
              </div>
            ))}
          </dl>
        </section>

        <section className={`${tile} lg:col-span-4`}>
          <TileHead title="Booking status" note={`${bookings.length} bookings in total`} to="/admin/bookings" />
          <Donut
            centerLabel="bookings"
            segments={[
              { label: "Confirmed", value: statusCount("confirmed"), color: "#f59e0b" },
              { label: "Completed", value: statusCount("completed"), color: "#10b981" },
              { label: "Cancelled", value: statusCount("cancelled"), color: "#d6d3d1" },
            ]}
          />
        </section>

        <section className={`${tile} lg:col-span-4`}>
          <TileHead title="Needs your attention" note="Jump straight to the work" />
          <ul className="space-y-2">
            {attention.map(({ icon: Icon, label, count, to }) => (
              <li key={label}>
                <Link to={to} className="group flex items-center gap-3.5 rounded-2xl bg-stone-50 p-3.5 transition hover:bg-amber-50">
                  <span className={`grid size-10 place-items-center rounded-xl ${count ? "bg-stone-900 text-amber-400" : "bg-white text-stone-400"}`}><Icon className="size-[18px]" aria-hidden="true" /></span>
                  <span className="flex-1 text-sm font-medium text-stone-800">{label}</span>
                  <span className={`font-display text-2xl ${count ? "text-stone-900" : "text-stone-300"}`}>{count}</span>
                  <ChevronRight className="size-4 text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-stone-600" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Bento row 2 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className={`${tile} lg:col-span-5`}>
          <TileHead title="Revenue by month" note="Last 6 months · current month highlighted" />
          <BarChart data={months} format={compactRupees} height={210} />
        </section>

        <section className={`${tile} lg:col-span-7`}>
          <TileHead title="Booking activity" note={`${heatTotal} bookings made in the last 12 weeks`} />
          <Heatmap days={heat} />
        </section>
      </div>

      {/* Bento row 3 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className={`${tile} lg:col-span-5`}>
          <TileHead title="Top performing cars" note="By number of bookings" to="/admin/cars" cta="Cars" />
          {topCars.length === 0 ? (
            <p className="text-sm text-stone-500">No bookings yet.</p>
          ) : (
            <ul className="space-y-5">
              {topCars.map(([name, v], i) => (
                <li key={name} className="flex items-center gap-4">
                  <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-2xl bg-stone-100">
                    {v.image && <img src={imageUrl(v.image, 200)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />}
                    <span className="absolute top-1 left-1 grid size-5 place-items-center rounded-full bg-stone-900/80 text-xs font-semibold text-white">{i + 1}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-sm font-semibold text-stone-900">{name}</p>
                      <p className="shrink-0 text-xs text-stone-500">{compactRupees(v.paise)}</p>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-stone-100"><div className="h-1.5 rounded-full bg-gradient-to-r from-amber-300 to-amber-500" style={{ width: `${(v.count / topMax) * 100}%` }} /></div>
                    <p className="mt-1.5 text-xs text-stone-500">{v.count} {v.count === 1 ? "booking" : "bookings"}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${tile} lg:col-span-7`}>
          <TileHead title="Latest bookings" note="Newest first" to="/admin/bookings" />
          {bookings.length === 0 ? (
            <p className="text-sm text-stone-500">No bookings yet.</p>
          ) : (
            <ul className="-mx-2 divide-y divide-stone-100">
              {bookings.slice(0, 6).map((b) => (
                <li key={b._id}>
                  <Link to={`/admin/bookings/${b._id}`} className="flex items-center gap-4 rounded-2xl px-2 py-3 transition hover:bg-stone-50">
                    <div className="h-11 w-16 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                      {b.carId?.images?.[0] && <img src={imageUrl(b.carId.images[0].url, 160)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-stone-900">{b.carId?.displayName || "Removed car"}</p>
                      <p className="truncate text-xs text-stone-500">{b.userId?.name || "Customer"} · {new Date(b.startDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })} – {new Date(b.endDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })}</p>
                    </div>
                    <span className="hidden text-sm font-semibold text-stone-900 tabular-nums sm:block">{rupees(money(b))}</span>
                    <StatusBadge status={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Bento row 4 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className={`${tile} lg:col-span-6`}>
          <TileHead title="Unread messages" note="From the Contact page" to="/admin/messages" cta="Inbox" />
          {messages.items.length === 0 ? (
            <p className="rounded-2xl bg-stone-50 p-5 text-sm text-stone-500">You are all caught up.</p>
          ) : (
            <ul className="space-y-2">
              {messages.items.map((m) => (
                <li key={m._id}>
                  <Link to={`/admin/messages?open=${m._id}`} className="flex items-center gap-3.5 rounded-2xl bg-stone-50 p-3.5 transition hover:bg-amber-50">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-stone-900 text-sm font-semibold text-amber-400">{m.name?.[0]?.toUpperCase() || "?"}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-stone-900">{m.name} <span className="font-normal text-stone-400">· {m.topic}</span></p>
                      <p className="truncate text-xs text-stone-500">{m.message}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${tile} lg:col-span-6`}>
          <TileHead title="Community" note={`${userStats?.total ?? 0} accounts in total`} to="/admin/users" cta="Users" />
          <div className="grid grid-cols-2 gap-3">
            {[
              [CarFront, "Cars", cars.length],
              [UserRound, "Customers", userStats?.users ?? 0],
              [MapPin, "Drivers pending", pendingDrivers.length],
              [FileText, "Docs pending", pendingDocuments.length],
            ].map(([Icon, label, value]) => (
              <div key={label} className="rounded-2xl bg-stone-50 p-4">
                <Icon className="size-5 text-amber-600" aria-hidden="true" />
                <p className="mt-4 font-display text-4xl text-stone-900">{value}</p>
                <p className="text-xs text-stone-500">{label}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

