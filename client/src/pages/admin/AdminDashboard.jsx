import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, CarFront, CheckCheck, Compass, FileSignature, Gauge as Meter, Fuel, FileText, Gem, IdCard, Inbox, Plus, Star, UserRound, UserRoundPlus } from "lucide-react";
import toast from "react-hot-toast";
import * as authApi from "../../api/auth.api.js";
import * as agreementApi from "../../api/agreement.api.js";
import * as carApi from "../../api/car.api.js";
import * as documentApi from "../../api/document.api.js";
import * as messageApi from "../../api/message.api.js";
import * as reviewApi from "../../api/review.api.js";
import * as tripApi from "../../api/trip.api.js";
import * as weddingApi from "../../api/wedding.api.js";
import { useAuth } from "../../context/AuthContext.js";
import { Initials, Panel } from "../../components/admin/Detail.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import CarPhoto from "../../components/admin/CarPhoto.jsx";
import { AreaChart, BarRows, Columns, Donut, DotRows, Gauge, HeatMap, PartList, Pictures, SplitBar, TreeMap, UpDown, compactRupees, rupees } from "../../components/admin/charts.jsx";
import Button from "../../components/ui/Button.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import { PageLoader } from "../../components/Spinner.jsx";
import { HelpCalls } from "../../components/admin/TripProof.jsx";
import { bookingState, openBills, paymentSummary } from "../../utils/format.js";
import StatusBoard from "../../components/admin/StatusBoard.jsx";
import { getErrorMessage } from "../../utils/errors.js";
import { useLive } from "../../live/live.js";

const day = (d, opts) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", ...opts });
const utc = { timeZone: "UTC" };
const All = ({ to, children }) => <Link to={to} className="-my-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-bold text-stone-900 underline-offset-4 hover:underline">{children} <ArrowRight className="size-4" aria-hidden="true" /></Link>;

// One colour for one meaning, on every chart
const ink = "#16171b", yellow = "#ffb900", green = "#0b7a52", blue = "#1b6cff", red = "#c4161c", grey = "#b4b9c3";

// Counts the main dashboard request does not have. A part that fails stays null and says so on the page.
async function loadMore() {
  const safe = (promise) => promise.catch(() => null);
  const count = (get, params) => safe(get({ ...params, limit: 1 }).then((r) => r.total));
  const [agreements, cars, driversYes, driversNo, docsYes, docsNo, read, replied, reviews, trips, weddings] = await Promise.all([
    safe(agreementApi.getAgreementStats()),
    safe(carApi.getCars({ all: true }).then((r) => r.items.map((c) => ({ type: c.categoryId?.name || "No car type", place: c.locationId?.name || "No pickup point" })))),
    count(carApi.getDrivers, { verification: "verified" }),
    count(carApi.getDrivers, { verification: "rejected" }),
    count(documentApi.getDocuments, { reviewStatus: "verified" }),
    count(documentApi.getDocuments, { reviewStatus: "rejected" }),
    count(messageApi.getMessages, { status: "read" }),
    count(messageApi.getMessages, { status: "replied" }),
    safe(reviewApi.getReviews({ status: "published", limit: 100 }).then((r) => ({ average: r.averageRating, total: r.total, stars: [5, 4, 3, 2, 1].map((n) => r.items.filter((x) => Math.round(x.rating) === n).length) }))),
    safe(tripApi.getTripStats()),
    safe(weddingApi.getWeddingStats()),
  ]);
  return { agreements, cars, driversYes, driversNo, docsYes, docsNo, read, replied, reviews, trips, weddings };
}

// Shows its children once the numbers are here: undefined = still loading, null = did not load
function Ready({ when, children }) {
  if (when.some((x) => x === null)) return <p className="text-sm text-stone-600">This could not be loaded. Reload the page to try again.</p>;
  if (when.some((x) => x === undefined)) return <Skeleton className="h-32 w-full" />;
  return children();
}

// How many times each name appears, most first. Everything after the first `max` is added together.
function tally(list, max = 6) {
  const all = Object.entries(list.reduce((t, name) => ({ ...t, [name]: (t[name] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));
  if (all.length <= max) return all;
  return [...all.slice(0, max - 1), { label: "All others", value: all.slice(max - 1).reduce((t, x) => t + x.value, 0) }];
}

function Group({ title, children }) {
  return <section className="pt-5"><h2 className="mb-3 text-[1.6rem] leading-tight text-stone-900">{title}</h2>{children}</section>;
}

// One booking as a line: photo, car, customer, and something on the right
function BookingLine({ booking: b, children }) {
  return (
    <li>
      <Link to={`/admin/bookings/${b._id}`} className="-mx-2 flex items-center gap-4 rounded-xl px-2 py-3 transition-colors hover:bg-amber-50">
        <CarPhoto src={b.carId?.images?.[0]?.url} className="w-24" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-stone-900">{b.carId?.displayName || "Car removed"}</span>
          <span className="block truncate text-xs text-stone-600">{b.userId?.name || "Customer"}</span>
        </span>
        {children}
      </Link>
    </li>
  );
}

// Admin home: what needs doing first, then the main numbers, then charts for bookings, cars, people and the website.
export default function AdminDashboard() {
  const { user } = useAuth();
  const [cars, setCars] = useState([]);
  const [pendingDrivers, setPendingDrivers] = useState(0);
  const [pendingDocuments, setPendingDocuments] = useState(0);
  const [userStats, setUserStats] = useState();
  const [drivers, setDrivers] = useState([]);
  const [more, setMore] = useState({});
  const [bookings, setBookings] = useState([]);
  const [messages, setMessages] = useState({ items: [], total: 0 });
  const [range, setRange] = useState("30");
  const [loading, setLoading] = useState(true);
  const [round, setRound] = useState(0); // one more each time something changed
  useLive(["bookings", "trips", "weddings", "messages", "documents", "drivers"], () => setRound((n) => n + 1));

  useEffect(() => {
    let alive = true;
    const apply = (d) => {
      setCars(d.cars || []);
      setPendingDrivers(d.pendingDrivers || 0);
      setPendingDocuments(d.pendingDocuments || 0);
      setBookings(d.bookings || []);
      setUserStats(d.userStats);
      setDrivers(d.drivers || []);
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
      .catch((error) => { if (alive && !round) toast.error(getErrorMessage(error)); })
      .finally(() => { if (alive) setLoading(false); });

    loadMore().then((r) => { if (alive) setMore(r); });

    return () => { alive = false; };
  }, [round]);

  if (loading) return <PageLoader />;

  // ---- Numbers (worked out in the browser from all bookings) ----
  const counted = bookings.filter((b) => b.status !== "cancelled");
  const money = (b) => b.finalPaise ?? b.estimatedPaise ?? 0;
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const today = startOfDay(new Date());
  const monthStart = (o) => new Date(today.getFullYear(), today.getMonth() + o, 1);
  const inMonth = (list, o) => list.filter((b) => { const t = new Date(b.createdAt); return t >= monthStart(o) && t < monthStart(o + 1); });
  const sum = (list) => list.reduce((t, b) => t + money(b), 0);

  const revenueNow = sum(inMonth(counted, 0));
  const revenuePrev = sum(inMonth(counted, -1));
  const dayKey = (d) => new Date(d).toISOString().slice(0, 10);
  const todayKey = dayKey(new Date(today.getTime() - today.getTimezoneOffset() * 60000));
  const confirmed = bookings.filter((b) => b.status === "confirmed");
  const pickups = confirmed.filter((b) => dayKey(b.startDate) >= todayKey).sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
  const onRoad = new Set(confirmed.filter((b) => dayKey(b.startDate) <= todayKey && dayKey(b.endDate) >= todayKey).map((b) => String(b.carId?._id || b.carId)));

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

  const months = Array.from({ length: 6 }, (_, i) => ({
    label: monthStart(i - 5).toLocaleDateString("en-IN", { month: "short" }),
    value: sum(inMonth(counted, i - 5)),
  }));

  // Cars going out and coming back, today and the six days after
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${todayKey}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    const key = dayKey(d);
    return { label: i ? d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", ...utc }) : "Today", up: confirmed.filter((b) => dayKey(b.startDate) === key).length, down: confirmed.filter((b) => dayKey(b.endDate) === key).length };
  });
// Pickups on each weekday, for this month and the five before it
  const busy = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => ({ label, values: [0, 0, 0, 0, 0, 0] }));
  counted.forEach((b) => {
    const d = new Date(b.startDate);
    const ago = (today.getFullYear() - d.getUTCFullYear()) * 12 + today.getMonth() - d.getUTCMonth();
    if (ago >= 0 && ago < 6) busy[(d.getUTCDay() + 6) % 7].values[5 - ago] += 1;
  });

  // Adds up bookings and money for every car or customer
  const addUp = (idOf, infoOf) => Object.values(counted.reduce((t, b) => {
    const id = idOf(b);
    if (!id) return t;
    t[id] = t[id] || { ...infoOf(b), count: 0, paise: 0 };
    t[id].count += 1;
    t[id].paise += money(b);
    return t;
  }, {}));
  const times = (n) => `${n} ${n === 1 ? "booking" : "bookings"}`;
  const topCars = addUp((b) => b.carId?._id, (b) => ({ label: b.carId.displayName, image: b.carId.images?.[0]?.url })).sort((a, b) => b.count - a.count || b.paise - a.paise).slice(0, 5);
  const topCustomers = addUp((b) => b.userId?._id, (b) => ({ id: b.userId._id, label: b.userId.name })).sort((a, b) => b.paise - a.paise).slice(0, 5);

  // Every car is in exactly one of these four groups
  const carNow = { out: 0, free: 0, service: 0, off: 0 };
  cars.forEach((c) => {
    if (onRoad.has(String(c._id))) carNow.out += 1;
    else if (c.availability === "in_service" || c.status === "maintenance") carNow.service += 1;
    else if ((c.availability && c.availability !== "available") || c.status !== "available") carNow.off += 1;
    else carNow.free += 1;
  });
  const byStatus = (status) => bookings.filter((b) => bookingState(b) === status).length;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const todo = [
    { icon: Meter, one: "ride waits for your OK to start", many: "rides wait for your OK to start", none: "No start photos to check", count: byStatus("start"), to: "/admin/bookings?status=start" },
    { icon: CheckCheck, one: "finished trip to agree to", many: "finished trips to agree to", none: "No finished trips to check", count: bookings.filter((b) => bookingState(b) === "checking" && b.finishByAdmin !== "yes").length, to: "/admin/bookings?status=checking" },
    { icon: CheckCheck, one: "car comes back", many: "cars come back", none: "No car waits for you", count: byStatus("returning"), to: "/admin/bookings?status=returning" },
    { icon: IdCard, one: "self drive with papers to check", many: "self drives with papers to check", none: "No licence or ID to check", count: byStatus("papers"), to: "/admin/bookings?status=papers" },
    { icon: UserRoundPlus, one: "car nobody brings yet", many: "cars nobody brings yet", none: "Every self drive car has a driver to bring it", count: byStatus("bring"), to: "/admin/bookings?status=bring" },
    { icon: UserRoundPlus, one: "booking needs a driver", many: "bookings need a driver", none: "Every booking has a driver", count: byStatus("waiting"), to: "/admin/bookings?status=waiting" },
    { icon: Meter, one: "trip with proof that does not fit", many: "trips with proof that does not fit", none: "All proof fits together", count: bookings.filter((b) => b.proofWrong).length, to: "/admin/bookings?status=proof" },
    { icon: Fuel, one: "fuel bill to check", many: "fuel bills to check", none: "No fuel bills to check", count: bookings.reduce((n, b) => n + openBills(b).length, 0), to: "/admin/bookings?status=fuel" },
    { icon: FileSignature, one: "agreement waits for the customer's signature", many: "agreements wait for the customer's signature", none: "No signatures to collect", count: more.agreements?.issued || 0, to: "/admin/agreements?status=issued" },
    { icon: Inbox, one: "message to answer", many: "messages to answer", none: "No new messages", count: messages.total, to: "/admin/messages?status=new" },
    { icon: FileText, one: "document to check", many: "documents to check", none: "No documents to check", count: pendingDocuments, to: "/admin/documents?status=pending" },
    { icon: IdCard, one: "driver to approve", many: "drivers to approve", none: "No drivers to approve", count: pendingDrivers, to: "/admin/drivers?verification=pending" },
    { icon: Compass, one: "trip booking to confirm", many: "trip bookings to confirm", none: "No trip bookings to confirm", count: more.trips?.pending || 0, to: "/admin/trip-bookings?status=pending" },
    { icon: Gem, one: "wedding booking to confirm", many: "wedding bookings to confirm", none: "No wedding bookings to confirm", count: more.weddings?.pending || 0, to: "/admin/weddings?status=pending" },
  ];
  const waiting = todo.reduce((t, x) => t + x.count, 0);
  const numbers = [
    { label: "Booked this month", value: rupees(revenueNow), note: `${rupees(revenuePrev)} last month` },
    { label: "New bookings this month", value: inMonth(bookings, 0).length, note: `${inMonth(bookings, -1).length} last month` },
    { label: "Cars out today", value: onRoad.size, note: `of ${cars.length} cars` },
    { label: "Pickups coming up", value: pickups.length, note: pickups[0] ? `next on ${day(pickups[0].startDate, utc)}` : "none planned" },
    { label: "Money received", value: rupees(bookings.reduce((t, b) => t + paymentSummary(b).paid, 0) / 1), note: "cash and online" },
    { label: "Still to be paid", value: rupees(counted.reduce((t, b) => t + paymentSummary(b).balance, 0)), note: "on car bookings" },
    { label: "Booked since the start", value: rupees(sum(counted)), note: times(counted.length) },
    { label: "One booking is worth", value: counted.length ? rupees(sum(counted) / counted.length) : "–", note: "on average" },
    { label: "Customers", value: userStats?.users ?? "–", note: userStats?.blocked ? `${userStats.blocked} accounts blocked` : "no one is blocked" },
    { label: "Review stars", value: more.reviews?.total ? more.reviews.average : "–", note: more.reviews ? `out of 5, from ${more.reviews.total} ${more.reviews.total === 1 ? "review" : "reviews"}` : "" },
  ];

  return (
    <div className="space-y-3 sm:space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-3xl bg-amber-400 p-5 text-stone-900 sm:p-8">
        <div>
          <h1 className="text-[2rem] leading-tight sm:text-[2.9rem]">{greeting}, {user?.name?.split(" ")[0] || "there"}</h1>
          <p className="mt-1 text-base">{waiting ? `${waiting} ${waiting === 1 ? "thing is" : "things are"} waiting for you today.` : "Nothing is waiting for you today."}</p>
        </div>
        <div className="flex w-full gap-2.5 max-sm:*:grow max-sm:*:!px-3 sm:w-auto">
          <Button to="/admin/bookings" size="lg" className="hover:!border-white hover:!bg-white"><CalendarDays className="size-5" aria-hidden="true" /> Bookings</Button>
          <Button to="/admin/cars/new" size="lg" variant="secondary" className="!bg-transparent hover:!bg-stone-900"><Plus className="size-5" aria-hidden="true" /> Add car</Button>
        </div>
      </header>

      <HelpCalls />

      {waiting > 0 && (
        <ul aria-label="To do" className="grid gap-2.5 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3">
          {todo.filter((x) => x.count > 0).map(({ icon: Icon, one, many, count, to }) => (
            <li key={one}>
              <Link to={to} className="flex h-full items-center gap-4 rounded-2xl bg-white p-3.5 text-stone-900 transition-colors hover:bg-amber-100 sm:p-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-stone-900 text-amber-400"><Icon className="size-5" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1 text-sm leading-tight font-bold">{count === 1 ? one : many}</span>
                <span className="font-display text-3xl leading-none tabular-nums">{count}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-6 rounded-3xl bg-white p-4 pt-5 sm:p-7 xl:grid-cols-4">
        {numbers.map(({ label, value, note }) => (
          <div key={label} className="flex flex-col">
            <dt className="text-sm text-stone-600">{label}</dt>
            <dd className="mt-0.5 font-display text-[1.7rem] leading-tight text-stone-900 tabular-nums sm:text-[2.1rem]">{value}</dd>
            <dd className="text-xs text-stone-500">{note}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 items-start gap-3 sm:gap-4 xl:grid-cols-2">
        <Panel title="Next pickups" aside={<All to="/admin/bookings?sort=startDate">See all</All>}>
          {pickups.length === 0 ? <p className="text-sm text-stone-600">No pickups are planned.</p> : (
            <ul className="divide-y divide-stone-200">
              {pickups.slice(0, 5).map((b) => (
                <BookingLine key={b._id} booking={b}>
                  <span className={`shrink-0 rounded-md px-2.5 pt-1 pb-0.5 text-sm font-bold ${dayKey(b.startDate) === todayKey ? "bg-amber-400 text-stone-900" : "bg-stone-100 text-stone-900"}`}>{dayKey(b.startDate) === todayKey ? "Today" : day(b.startDate, utc)}</span>
                </BookingLine>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Newest bookings" aside={<All to="/admin/bookings">See all</All>}>
          {bookings.length === 0 ? <p className="text-sm text-stone-600">No bookings yet.</p> : (
            <ul className="divide-y divide-stone-200">
              {bookings.slice(0, 5).map((b) => (
                <BookingLine key={b._id} booking={b}>
                  <span className="flex shrink-0 flex-col items-end gap-1"><span className="text-sm font-bold text-stone-900 tabular-nums">{rupees(money(b))}</span><StatusBadge status={bookingState(b)} /></span>
                </BookingLine>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Group title="Status of everything">
        <StatusBoard bookings={bookings} drivers={drivers} trips={more.trips} weddings={more.weddings} agreements={more.agreements} />
      </Group>

      <Group title="Bookings and money">
        <div className="grid grid-cols-1 gap-3 sm:gap-4 xl:grid-cols-3">
          <Panel title="Money from bookings, day by day" description={`${rupees(trendTotal)} booked in the last ${days} days. Cancelled bookings are not counted.`} className="xl:col-span-2">
            <Tabs label="How many days" value={range} onChange={setRange} className="mb-5 !bg-stone-100" tabs={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }]} />
            <AreaChart label="Money booked for each day" height={240} data={trend} format={(v, axis) => (axis ? compactRupees(v) : rupees(v))} />
          </Panel>
          <Panel title="All bookings" description="Since the start">
            <Donut text="bookings" parts={[
              { label: "Needs a driver", value: byStatus("waiting"), color: yellow, to: "/admin/bookings?status=waiting" },
              { label: "Confirmed", value: byStatus("confirmed"), color: green, to: "/admin/bookings?status=confirmed" },
              { label: "On the road", value: byStatus("running") + byStatus("checking"), color: ink, to: "/admin/bookings?status=running" },
              { label: "Completed", value: byStatus("completed"), color: blue, to: "/admin/bookings?status=completed" },
              { label: "Cancelled", value: byStatus("cancelled"), color: grey, to: "/admin/bookings?status=cancelled" },
            ]} />
          </Panel>
          <Panel title="Money, month by month" description="The last 6 months">
            <Columns data={months} format={compactRupees} now={5} />
          </Panel>
          <Panel title="Next 7 days" description="Cars going out and coming back">
            <UpDown data={week} up={{ name: "Going out", color: yellow }} down={{ name: "Coming back", color: ink }} />
          </Panel>
          <Panel title="Busiest pickup days" description="Number of pickups. A darker square is a busier day.">
            <HeatMap rows={busy} columns={months.map((m) => m.label)} />
          </Panel>
        </div>
      </Group>

      <Group title="Cars">
        <div className="grid grid-cols-1 gap-3 sm:gap-4 xl:grid-cols-3">
          <Panel title="Your cars today" description={`${cars.length} cars in total`} aside={<All to="/admin/cars">All cars</All>}>
            <Pictures icon={CarFront} one="cars" parts={[
              { label: "Out with a customer", value: carNow.out, color: yellow, dark: true },
              { label: "Free to book", value: carNow.free, color: green },
              { label: "In service", value: carNow.service, color: blue },
              { label: "Not available", value: carNow.off, color: grey, dark: true },
            ]} />
          </Panel>
          <Panel title="Cars of each type" description="A bigger tile means more cars" aside={<All to="/admin/categories">Car types</All>}>
            <Ready when={[more.cars]}>{() => (more.cars.length ? <TreeMap items={tally(more.cars.map((c) => c.type), 7)} /> : <p className="text-sm text-stone-600">No cars yet.</p>)}</Ready>
          </Panel>
          <Panel title="Cars at each pickup point" aside={<All to="/admin/locations">Points</All>}>
            <Ready when={[more.cars]}>{() => (more.cars.length ? <DotRows rows={tally(more.cars.map((c) => c.place), 5)} /> : <p className="text-sm text-stone-600">No cars yet.</p>)}</Ready>
          </Panel>
          <Panel title="Most booked cars" className="xl:col-span-2">
            <BarRows empty="No bookings yet." rows={topCars.map((c) => ({ label: c.label, value: c.count, text: times(c.count), note: `${rupees(c.paise)} booked`, media: <CarPhoto src={c.image} className="w-24 sm:w-28" /> }))} />
          </Panel>
          <Panel title="Best customers" description="By money booked">
            {topCustomers.length === 0 ? <p className="text-sm text-stone-600">No bookings yet.</p> : (
              <ol className="divide-y divide-stone-200">
                {topCustomers.map((c, i) => (
                  <li key={c.id} className="flex items-center gap-3 py-3 text-sm">
                    <span className="w-5 shrink-0 font-display text-xl text-stone-900">{i + 1}</span>
                    <Initials name={c.label} className="size-11 text-sm" />
                    <span className="min-w-0 flex-1"><span className="block truncate font-bold text-stone-900">{c.label}</span><span className="block text-xs text-stone-600">{times(c.count)}</span></span>
                    <span className="shrink-0 font-bold text-stone-900 tabular-nums">{rupees(c.paise)}</span>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>
      </Group>

      <Group title="People and website">
        <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Panel title="Accounts" aside={<All to="/admin/users">Open</All>}>
            <Ready when={[userStats]}>{() => <Donut text="accounts" middle={userStats.total} parts={[
              { label: "Customers", value: userStats.users || 0, color: yellow, to: "/admin/users?role=user" },
              { label: "Drivers", value: userStats.drivers || 0, color: blue, to: "/admin/users?role=driver" },
              { label: "Admins", value: userStats.admins || 0, color: ink, to: "/admin/users?role=admin" },
            ]} />}</Ready>
          </Panel>
          <Panel title="Drivers" aside={<All to="/admin/drivers">Open</All>}>
            <Ready when={[more.driversYes, more.driversNo]}>{() => <Pictures icon={UserRound} one="drivers" parts={[
              { label: "Waiting for you", value: pendingDrivers, color: yellow, dark: true, to: "/admin/drivers?verification=pending" },
              { label: "Approved", value: more.driversYes, color: green, to: "/admin/drivers?verification=verified" },
              { label: "Rejected", value: more.driversNo, color: red, to: "/admin/drivers?verification=rejected" },
            ]} />}</Ready>
          </Panel>
          <Panel title="Documents" aside={<All to="/admin/documents">Open</All>}>
            <Ready when={[more.docsYes, more.docsNo]}>{() => <SplitBar parts={[
              { label: "Waiting for you", value: pendingDocuments, color: yellow, to: "/admin/documents?status=pending" },
              { label: "Approved", value: more.docsYes, color: green, to: "/admin/documents?status=verified" },
              { label: "Rejected", value: more.docsNo, color: red, to: "/admin/documents?status=rejected" },
            ]} />}</Ready>
          </Panel>
          <Panel title="Messages" aside={<All to="/admin/messages">Open</All>}>
            <Ready when={[more.read, more.replied]}>{() => (
              <>
                <Gauge color={green} value={more.replied} total={messages.total + more.read + more.replied} text="answered" />
                <PartList parts={[
              { label: "Not read", value: messages.total, color: yellow, to: "/admin/messages?status=new" },
              { label: "Read, no answer yet", value: more.read, color: grey, to: "/admin/messages?status=read" },
              { label: "Answered", value: more.replied, color: green, to: "/admin/messages?status=replied" },
           ]} />
              </>
            )}</Ready>
          </Panel>
          <Panel title="Group trips" aside={<All to="/admin/trips">Open</All>}>
            <Ready when={[more.trips]}>{() => (
              <>
                <Gauge value={more.trips.bookedSeats || 0} total={more.trips.totalSeats} text="of seats taken" />
                <PartList parts={[
                  { label: "Seats taken", value: more.trips.bookedSeats || 0, color: yellow },
                  { label: "Seats still free", value: Math.max(0, (more.trips.totalSeats || 0) - (more.trips.bookedSeats || 0)), color: "#e8eaee" },
                ]} />
                <p className="mt-3 text-sm text-stone-600">{more.trips.openTrips} {more.trips.openTrips === 1 ? "trip is" : "trips are"} open. {rupees((more.trips.revenue || 0) * 100)} booked in total.</p>
              </>
            )}</Ready>
          </Panel>
          <Panel title="Wedding bookings" aside={<All to="/admin/weddings">Open</All>}>
            <Ready when={[more.weddings]}>{() => (
              <>
                <SplitBar parts={[
                  { label: "Waiting for you", value: more.weddings.pending, color: yellow, to: "/admin/weddings?status=pending" },
                  { label: "Confirmed", value: more.weddings.confirmed, color: green, to: "/admin/weddings?status=confirmed" },
                  { label: "Completed", value: more.weddings.completed, color: blue, to: "/admin/weddings?status=completed" },
                  { label: "Cancelled", value: more.weddings.cancelled, color: grey, to: "/admin/weddings?status=cancelled" },
                ]} />
                <p className="mt-3 text-sm text-stone-600">{rupees(more.weddings.revenue * 100)} booked in total, {rupees(more.weddings.leftToPay * 100)} left to pay.</p>
              </>
            )}</Ready>
          </Panel>
          <Panel className="md:col-span-full" title="Review stars" description={more.reviews?.total > 100 ? "The newest 100 reviews" : undefined} aside={<All to="/admin/reviews">Open</All>}>
            <Ready when={[more.reviews]}>{() => (more.reviews.total === 0 ? <p className="text-sm text-stone-600">No reviews yet.</p> : (
              <>
                <p className="mb-4 flex items-center gap-3"><span className="font-display text-[2.6rem] leading-none text-stone-900">{more.reviews.average}</span><span aria-hidden="true" className="flex">{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`size-6 ${n <= Math.round(more.reviews.average) ? "fill-amber-400 text-stone-900" : "text-stone-300"}`} />)}</span><span className="sr-only">out of 5 stars</span></p>
                <BarRows rows={more.reviews.stars.map((value, i) => ({ label: `${5 - i} ${i === 4 ? "star" : "stars"}`, value }))} />
              </>
            ))}</Ready>
          </Panel>
        </div>
      </Group>
    </div>
  );
}
