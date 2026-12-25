import { useState } from "react";
import { Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as workApi from "../../api/work.api.js";
import { MoneyLine, Panel, showDateTime } from "../admin/Detail.jsx";
import Button from "../ui/Button.jsx";
import Choice from "../ui/Choice.jsx";
import Input from "../ui/Input.jsx";
import Modal from "../ui/Modal.jsx";
import { payText } from "./words.js";
import { formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

const RAISE = { perKm: [0.5, 1, 2], perDay: [50, 100, 200] };

// How the driver is paid, for every km or for every day, with buttons for a quick raise
function PayForm({ driver, onChange }) {
  const [payType, setPayType] = useState(driver.payType);
  const [perKm, setPerKm] = useState(String(driver.payPerKmPaise / 100));
  const [perDay, setPerDay] = useState(driver.payPerDayPaise ? String(driver.payPerDayPaise / 100) : "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [amount, setAmount] = payType === "perKm" ? [perKm, setPerKm] : [perDay, setPerDay];
  const raise = (by) => setAmount(String(Math.round(((Number(amount) || 0) + by) * 100) / 100));
  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await workApi.changePay(driver._id, { payType, perKm: perKm || 0, perDay: perDay || 0 });
      toast.success(`${driver.name} now gets ₹${amount} for each ${payType === "perKm" ? "km" : "day"}`);
      onChange();
    } catch (err) { setError(getErrorMessage(err)); } finally { setSaving(false); }
  }
  return (
      <form onSubmit={save} className="space-y-4" noValidate>
        <Choice label="Salary" value={payType} onChange={setPayType} options={[{ value: "perKm", label: "For each km" }, { value: "perDay", label: "For each day" }]} />
        {payType === "perKm"
          ? <Input label="Salary for one km (₹)" type="number" min="0" step="any" value={perKm} onChange={(e) => setPerKm(e.target.value)} />
          : <Input label="Salary for one day (₹)" type="number" min="1" step="any" value={perDay} onChange={(e) => setPerDay(e.target.value)} placeholder="800" />}
        <div role="group" aria-label="Quick raise">
          <p className="mb-1.5 text-sm font-bold text-stone-900">Give a raise</p>
          <div className="grid grid-cols-3 gap-2">{RAISE[payType].map((by) => <Button key={by} variant="secondary" onClick={() => raise(by)}>+ ₹{by}</Button>)}</div>
        </div>
        {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={saving}>Save pay</Button>
      </form>
  );
}

const PAY_NOTE = "A change counts from the next clock in. Old days stay the same. The driver gets a message.";

export const PayPanel = (props) => <Panel title="How is the driver paid?" description={PAY_NOTE}><PayForm {...props} /></Panel>;

// The same form in a box, for the list of all drivers
export const PayModal = ({ driver, onClose, onChange }) => (
  <Modal open onClose={onClose} labelledBy="payT">
    <h2 id="payT" className="pr-8 text-2xl text-stone-900">Pay of {driver.name}</h2>
    <p className="mt-1 mb-5 text-sm text-stone-600">Now {payText(driver)}. {PAY_NOTE}</p>
    <PayForm driver={driver} onChange={() => { onClose(); onChange(); }} />
  </Modal>
);

// Admin: earned, paid and still to pay. Writes down money that was given to the driver.
export function SalaryPanel({ report, onChange }) {
  const { salary, payments, driver } = report;
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const due = Math.max(0, salary.balancePaise);
  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await workApi.addSalary(driver._id, { amount: amount || due / 100, method, note });
      toast.success("Salary payment saved");
      setAmount(""); setNote("");
      onChange();
    } catch (err) { setError(getErrorMessage(err)); } finally { setSaving(false); }
  }
  async function remove(p) {
    if (!window.confirm(`Remove this payment of ${formatRupees(p.amountPaise)}?`)) return;
    try { await workApi.removeSalary(p._id); toast.success("Payment removed"); onChange(); } catch (err) { toast.error(getErrorMessage(err)); }
  }
  return (
    <Panel title="Salary, all months">
      <dl>
        <MoneyLine label="Earned">{formatRupees(salary.earnedPaise)}</MoneyLine>
        {salary.fuelPaise > 0 && <MoneyLine label="Fuel the driver paid">{formatRupees(salary.fuelPaise)}</MoneyLine>}
        <MoneyLine label="Paid">{formatRupees(salary.paidPaise)}</MoneyLine>
        <MoneyLine strong label={salary.balancePaise < 0 ? "Paid in advance" : "Still to pay"}>{formatRupees(Math.abs(salary.balancePaise))}</MoneyLine>
      </dl>
      {payments.length > 0 && (
        <ul className="mt-3 divide-y divide-stone-200 rounded-2xl bg-stone-100 px-4 text-sm">
          {payments.map((p) => (
            <li key={p._id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0"><p className="font-bold text-stone-900">{formatRupees(p.amountPaise)} {p.method === "cash" ? "in cash" : "online"}</p><p className="text-xs break-words text-stone-600">{[showDateTime(p.paidAt), p.note].filter(Boolean).join(", ")}</p></div>
              <button type="button" onClick={() => remove(p)} aria-label="Remove payment" title="Remove payment" className="grid size-11 shrink-0 place-items-center rounded-lg text-stone-600 hover:bg-red-100 hover:text-red-700"><Trash2 className="size-5" aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={save} className="mt-5 space-y-4" noValidate>
        <p className="text-sm text-stone-600">Pay the driver yourself, then write it down here. The website does not send money.</p>
        <Choice label="How did you pay?" value={method} onChange={setMethod} options={[{ value: "cash", label: "Cash" }, { value: "online", label: "Online (UPI or bank)" }]} />
        <Input label="Amount paid (₹)" type="number" min="1" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={String(due / 100)} hint={due ? `Leave empty if you paid the full ${formatRupees(due)}.` : undefined} />
        <Input label="Note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="You can leave this empty" />
        {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={saving}>Save payment</Button>
      </form>
    </Panel>
  );
}

const INDIA = 5.5 * 3600000;
const localTime = (value) => new Date(new Date(value).getTime() + INDIA).toISOString().slice(0, 16); // for the time field, in India time

// Admin: repair the meter numbers of one work time, or clock out a driver who forgot it
export function FixShift({ shift, onClose, onChange }) {
  const [startKm, setStartKm] = useState(String(shift.startKm));
  const [endKm, setEndKm] = useState(shift.endKm === null ? "" : String(shift.endKm));
  const [endAt, setEndAt] = useState(localTime(shift.endAt || Date.now()));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      // The time is sent only when it was changed or is needed, so the seconds of the real clock out stay
      const time = shift.open || endAt !== localTime(shift.endAt);
      await workApi.fixShift(shift._id, { startKm, endKm, ...(time && { endAt: endAt ? `${endAt}:00+05:30` : "" }) });
      toast.success("Work time changed");
      onClose();
      onChange();
    } catch (err) { setError(getErrorMessage(err)); setSaving(false); }
  }
  return (
    <Modal open onClose={onClose} labelledBy="fixT">
      <h2 id="fixT" className="pr-8 text-2xl text-stone-900">{shift.open ? "Clock out this driver" : "Change this work time"}</h2>
      <p className="mt-1 text-sm text-stone-600">{shift.car}, clocked in {showDateTime(shift.startAt)}. The salary is counted again.</p>
      <form onSubmit={save} className="mt-5 space-y-4" noValidate>
        <Input label="Meter at the start (km)" type="number" min="0" step="any" value={startKm} onChange={(e) => setStartKm(e.target.value)} />
        <Input label="Meter at the end (km)" type="number" min="0" step="any" value={endKm} onChange={(e) => setEndKm(e.target.value)} />
        <Input label="Clock out time" type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} />
        {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
        <div className="flex gap-2.5"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" className="flex-1" loading={saving}>Save</Button></div>
      </form>
    </Modal>
  );
}
