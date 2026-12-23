import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { today } from "../../storefront/fleet.js";

// Where, when and how. Sends the visitor to the car list with these choices.
export default function SearchForm({ locations }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ drive: "self", location: "", from: "", to: "" });
  const set = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value, ...(name === "from" && value && f.to && f.to < value ? { to: value } : {}) }));
  };
  const submit = (e) => {
    e.preventDefault();
    navigate(`/cars?${new URLSearchParams(Object.entries(form).filter(([, v]) => v))}`);
  };
  return (
    <section className="book" aria-label="Find a car">
      <form onSubmit={submit}>
        <fieldset className="mode">
          <legend className="vh">How do you want to travel?</legend>
          {[["self", "Self drive"], ["driver", "With driver"]].map(([v, text]) => <label key={v}><input type="radio" name="drive" value={v} checked={form.drive === v} onChange={set} /><span>{text}</span></label>)}
        </fieldset>
        <label className="field"><span>Pickup location</span><select name="location" value={form.location} onChange={set}><option value="">Any pickup point</option>{locations.map((l) => <option key={l._id} value={l._id}>{l.name}</option>)}</select></label>
        <label className="field"><span>Pickup date</span><input type="date" name="from" min={today()} value={form.from} onChange={set} /></label>
        <label className="field"><span>Return date</span><input type="date" name="to" min={form.from || today()} value={form.to} onChange={set} /></label>
        <button className="btn big" type="submit">Search cars</button>
      </form>
      <p className="terms">Free cancellation, insurance included and no hidden fees. Open daily, 7 am to 10 pm.</p>
    </section>
  );
}
