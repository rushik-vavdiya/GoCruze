import { useEffect, useId, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import * as locationApi from "../../api/location.api.js";
import Section from "../../components/admin/Section.jsx";
import PlacePicker from "../../components/admin/PlacePicker.jsx";
import Input from "../../components/ui/Input.jsx";
import Select from "../../components/ui/Select.jsx";
import Button from "../../components/ui/Button.jsx";
import { PageLoader } from "../../components/Spinner.jsx";
import { getErrorMessage, getFieldErrors } from "../../utils/errors.js";

const empty = { name: "", place: { country: "India", state: "", city: "" }, pincode: "", timezone: "Asia/Kolkata", active: true, coordinates: null };

const fromLocation = (l) => ({
  name: l.name,
  place: { country: l.address.country, state: l.address.state, city: l.address.city },
  pincode: l.address.pincode || "",
  timezone: l.timezone || "Asia/Kolkata",
  active: l.active,
  coordinates: l.coordinates || null,
});

// Admin page to add a location (/admin/locations/new) or edit one (/admin/locations/:id/edit).
export default function LocationForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(isEdit ? null : empty);
  const [timezones, setTimezones] = useState(["Asia/Kolkata"]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [pincodes, setPincodes] = useState([]);
  const [pincodeNote, setPincodeNote] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const pincodeListId = useId();

  useEffect(() => {
    if (!isEdit) return;
    locationApi.getLocation(id)
      .then(({ location }) => {
        const start = fromLocation(location);
        setForm(start);
        setTimezones([start.timezone]);
        loadPincodeSuggestions(start.place, false);
      })
      .catch((err) => setLoadError(getErrorMessage(err)));
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadPincodeSuggestions(place, fillMainPincode) {
    setPincodes([]);
    if (place.country !== "India" || !place.state || !place.city) return;
    try {
      const result = await locationApi.findPincodesByCity(place.state, place.city);
      setPincodes(result.items);
      if (fillMainPincode && result.mainPincode) {
        setForm((current) => ({ ...current, pincode: result.mainPincode }));
        setPincodeNote(`Filled with the main pincode of ${place.city}. Change it if needed.`);
      }
    } catch {
      setPincodes([]);
    }
  }

  async function handlePincode(event) {
    const value = event.target.value.replace(/\D/g, "").slice(0, 6);
    setForm((f) => ({ ...f, pincode: value }));
    setPincodeNote("");
    if (value.length !== 6) return;

    const known = pincodes.find((item) => item.pincode === value);
    if (known) return setPincodeNote(known.area);

    setLookingUp(true);
    try {
      const { place } = await locationApi.findPlaceByPincode(value);
      setForm((current) => ({ ...current, pincode: value, place: { country: place.country, state: place.state, city: place.city }, coordinates: place.coordinates || current.coordinates, timezone: "Asia/Kolkata" }));
      setTimezones(["Asia/Kolkata"]);
      setErrors((er) => ({ ...er, country: "", state: "", city: "" }));
      setPincodeNote(`${place.city}, ${place.state} · ${place.areas.slice(0, 3).join(", ")}`);
      loadPincodeSuggestions({ country: place.country, state: place.state, city: place.city }, false);
    } catch (error) {
      setPincodeNote(getErrorMessage(error));
    } finally {
      setLookingUp(false);
    }
  }

  function handlePlace(place, extra) {
    const updated = { ...form, place };
    if (extra.timezones?.length) { setTimezones(extra.timezones); updated.timezone = extra.timezones[0]; }
    if (extra.coordinates) updated.coordinates = extra.coordinates;
    if (place.city !== form.place.city && !extra.coordinates) updated.coordinates = null;
    if (place.city !== form.place.city) { updated.pincode = ""; setPincodeNote(""); }
    setForm(updated);
    setErrors((er) => ({ ...er, country: "", state: "", city: "" }));
    if (place.city && place.city !== form.place.city) loadPincodeSuggestions(place, true);
  }

  async function submit(event) {
    event.preventDefault();
    const found = {};
    if (!form.name.trim()) found.name = "Name is required";
    if (!form.place.country) found.country = "Please choose a country";
    if (!form.place.state) found.state = "Please choose a state";
    if (!form.place.city) found.city = "Please choose a city";
    setErrors(found);
    if (Object.keys(found).length) return toast.error("Please fix the highlighted fields");

    const body = {
      name: form.name.trim(),
      address: { country: form.place.country, state: form.place.state, city: form.place.city, pincode: form.pincode.trim() },
      timezone: form.timezone,
      active: form.active,
    };
    if (form.coordinates) body.coordinates = form.coordinates;

    setSaving(true);
    try {
      if (isEdit) await locationApi.updateLocation(id, body);
      else await locationApi.createLocation(body);
      toast.success(isEdit ? "Location saved" : "Location added");
      navigate("/admin/locations");
    } catch (error) {
      const fields = getFieldErrors(error);
      setErrors({ name: fields.name, country: fields["address.country"], state: fields["address.state"], city: fields["address.city"] });
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  if (loadError) return <p role="alert" className="rounded-2xl bg-red-50 p-5 text-sm text-red-800">{loadError} <Link to="/admin/locations" className="font-semibold underline">Back to locations</Link></p>;
  if (!form) return <PageLoader />;

  const actions = (
    <div className="flex gap-2">
      <Button variant="secondary" onClick={() => navigate("/admin/locations")}>Cancel</Button>
      <Button type="submit" loading={saving}>{isEdit ? "Save changes" : "Add location"}</Button>
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-3xl">
      <Link to="/admin/locations" className="inline-flex min-h-11 items-center gap-1.5 text-[13px] text-stone-500 hover:text-stone-900"><ArrowLeft className="size-3.5" aria-hidden="true" /> Back to locations</Link>
      <div className="mt-3 flex flex-col gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl leading-tight tracking-tight text-stone-900 sm:text-5xl">{isEdit ? "Edit location" : "Add a location"}</h1>
          <p className="mt-1 text-sm text-stone-500">A branch where customers pick up and return cars. Fields with * are required.</p>
        </div>
        {actions}
      </div>

      <div className="mt-6 space-y-6">
        <Section title="Name">
          <Input label="Location name *" value={form.name} onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); setErrors((er) => ({ ...er, name: undefined })); }} error={errors.name} placeholder="Pune Hinjewadi" />
        </Section>

        <Section title="Address">
          <div className="space-y-4">
            <PlacePicker value={form.place} onChange={handlePlace} errors={errors} />
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Input label="Pincode" value={form.pincode} onChange={handlePincode} placeholder="411057" inputMode="numeric" autoComplete="off" list={pincodeListId}
                  hint={lookingUp ? "Finding place..." : pincodeNote || "Type a pincode to fill state and city"} />
                <datalist id={pincodeListId}>{pincodes.map((item) => <option key={item.pincode} value={item.pincode}>{item.area}</option>)}</datalist>
              </div>
              <Select label="Timezone" value={form.timezone} onChange={(e) => setForm((f) => ({ ...f, timezone: e.target.value }))} options={timezones.map((z) => ({ value: z, label: z }))} hint="Set from the country." className="sm:col-span-2" />
            </div>
          </div>
        </Section>

        {isEdit && (
          <Section title="Status">
            <label className="flex min-h-11 items-center gap-2.5 text-sm text-stone-700"><input type="checkbox" checked={form.active} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} className="size-4 accent-stone-900" /> Open for bookings</label>
          </Section>
        )}
      </div>

      <div className="mt-6 flex justify-end border-t border-stone-200 pt-6">{actions}</div>
    </form>
  );
}
