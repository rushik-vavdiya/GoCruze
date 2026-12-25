import CountBadge from "../ui/CountBadge.jsx";
import Tabs from "../ui/Tabs.jsx";

// The steps of a ride, in order: [status, name, what happens here]. Same steps as STEPS in booking.service.js.
const STEPS = {
  driver: [
    ["waiting", "Needs a driver", "Choose a driver. That confirms the booking."],
    ["confirmed", "Confirmed", "A driver is chosen. On the day, the driver and the customer send a photo of the car meter."],
    ["start", "Check start photos", "Both photos are there. Compare them and say OK, then the driver can start."],
    ["running", "On the road", "The driver is driving. You have nothing to do, only fuel bills if there are any."],
    ["checking", "Finished? Agree", "The driver says the trip is finished. You and the customer both agree."],
    ["returning", "Car comes back", "Take the car, the money and the key. Then complete the ride.", true],
    ["completed", "Completed", "The ride is over and the bill is ready."],
  ],
  self: [
    ["papers", "Check papers", "Look at the driving licence and the ID, then confirm the booking."],
    ["bring", "Who brings the car?", "Choose a driver who brings the car to the customer."],
    ["confirmed", "Car goes to customer", "On the first day the driver hands over the car with a photo of the meter."],
    ["running", "Customer drives", "The customer has the car. You have nothing to do, only fuel bills if there are any."],
    ["returning", "Car comes back", "Check the car and the meter, take the money and the key. Then complete the ride.", true],
    ["completed", "Completed", "The ride is over and the bill is ready."],
  ],
};
const only = (status) => Object.keys(STEPS).filter((kind) => STEPS[kind].some(([s]) => s === status));

// Which part is open: from the address, or from a step that only one kind of ride has (links of the home page)
export function kindOf(kind, status) {
  if (STEPS[kind]) return kind;
  const kinds = only(status);
  return kinds.length === 1 ? kinds[0] : "";
}

// What is not a step of its own. "All" has no steps to press, so the common ones are here too.
export const moreFilters = (kind, { fuel, proof } = {}) => [
  ["", (kind ? "More filters" : "Every booking") + (fuel + proof > 0 ? ` (${fuel + proof} to check)` : "")],
  ...(kind ? [] : [["confirmed", "Confirmed"], ["running", "On the road"], ["returning", "Car comes back"], ["completed", "Completed"]]),
  ["fuel", `Fuel bills to check${fuel ? ` (${fuel})` : ""}`], ["proof", `Meter does not fit${proof ? ` (${proof})` : ""}`], ["cancelled", "Cancelled"],
];

// Admin: first with driver or without, then the steps of this ride with the number of bookings in each.
// Red badge: so many wait for the office. White: so many are here, nothing to do. Completed has no number.
export default function BookingSteps({ kind, status, badges: { steps: counts, need }, onChange }) {
  const waiting = (k) => Object.values(need?.[k] || {}).reduce((sum, n) => sum + n, 0);
  const steps = STEPS[kind], now = steps?.findIndex(([s]) => s === status) ?? -1;
  return (
    <section aria-label="Choose bookings" className="space-y-3">
      <Tabs label="Kind of ride" value={kind} onChange={(value) => onChange({ kind: value, status: "" })}
        tabs={[{ value: "", label: "All" }, { value: "driver", label: "With driver", waits: waiting("driver") }, { value: "self", label: "Without driver", waits: waiting("self") }]} />
      {steps && (
        <div className="rounded-3xl bg-white p-3 sm:p-4">
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 min-[87.5rem]:auto-cols-fr min-[87.5rem]:grid-flow-col min-[87.5rem]:grid-cols-none">
            {steps.map(([value, name], i) => {
              const count = value === "completed" ? 0 : counts?.[kind]?.[value] || 0, selected = i === now, waits = need?.[kind]?.[value] || 0;
              return (
                <li key={value}>
                  <button type="button" aria-pressed={selected} onClick={() => onChange({ kind, status: selected ? "" : value })}
                    className={`flex h-full min-h-20 w-full flex-col justify-between gap-2 rounded-xl p-3 text-left transition-colors ${selected ? "bg-stone-900 text-white" : waits ? "bg-amber-200 text-stone-900 hover:bg-amber-300" : "bg-stone-100 text-stone-700 hover:bg-stone-200"}`}>
                    <span className="flex w-full items-center justify-between">
                      <span className={`grid size-7 place-items-center rounded-full pt-0.5 text-sm font-bold ${selected ? "bg-amber-400 text-stone-900" : "bg-white text-stone-900"}`}>{i + 1}</span>
                      <span className="flex gap-1">{count - waits > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-white px-1.5 pt-0.5 text-xs font-bold text-stone-700">{count - waits}<span className="sr-only"> here, nothing to do</span></span>}<CountBadge n={waits} /></span>
                    </span>
                    <span className="text-sm leading-tight font-bold">{name}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 px-1 text-sm text-stone-900">{now >= 0 ? <><b>Step {now + 1}:</b> {steps[now][2]}</> : "Press a step to see its bookings. A red number waits for you."}</p>
        </div>
      )}
    </section>
  );
}
