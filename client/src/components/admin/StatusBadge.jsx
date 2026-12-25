const green = "bg-emerald-100 text-emerald-900", yellow = "bg-amber-200 text-stone-900", red = "bg-red-100 text-red-800", grey = "bg-stone-200 text-stone-700", blue = "bg-sky-100 text-sky-900";

// [colour, words]. The words are what a person would say, not the value saved in the database.
const looks = {
  available: [green, "Ready"], maintenance: [yellow, "In service"], unavailable: [grey, "Not available"], retired: [grey, "Retired"],
  pending: [yellow, "Waiting"], verified: [green, "Approved"], rejected: [red, "Rejected"],
  papers: [yellow, "Check papers"], papersAgain: [grey, "Waits for new photo"], bring: [yellow, "Who brings the car?"],
  waiting: [yellow, "Needs a driver"], checking: [yellow, "Finished? Agree"], running: [blue, "On the road"], start: [yellow, "Check start photos"], returning: [yellow, "Car comes back"], confirmed: [green, "Confirmed"], completed: [grey, "Completed"], cancelled: [grey, "Cancelled"],
  active: [green, "Active"], blocked: [red, "Blocked"],
  published: [green, "On the website"], hidden: [grey, "Hidden"],
  new: [yellow, "Not read"], read: [grey, "Read"], replied: [green, "Replied"],
  open: [green, "Open"], closed: [grey, "Closed"], full: [blue, "Full"], past: [grey, "Past"],
  unpaid: [red, "Not paid"], partial: [yellow, "Part paid"], paid: [green, "Paid"], missing: [red, "Not uploaded"],
};

// Small coloured label. `label` changes the words, the colour still follows `status`.
export default function StatusBadge({ status, label }) {
  const [colour, words] = looks[status] || [grey, status];
  return <span className={`inline-flex items-center rounded-md px-2.5 pt-1 pb-0.5 text-xs leading-5 font-bold whitespace-nowrap ${colour}`}>{label || words}</span>;
}
