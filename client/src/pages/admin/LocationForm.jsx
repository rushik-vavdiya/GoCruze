import { useEffect, useId, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import * as locationApi from "../../api/location.api.js";
import FormPage, { FormLoadError } from "../../components/admin/FormPage.jsx";
import More from "../../components/admin/More.jsx";
import Section from "../../components/admin/Section.jsx";
import Switch from "../../components/ui/Switch.jsx";
import PlacePicker from "../../components/admin/PlacePicker.jsx";
import Input from "../../components/ui/Input.jsx";
import Select from "../../components/ui/Select.jsx";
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
    if (!form.name.trim()) found.name = "Please write a name";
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
      toast.success(isEdit ? "Pickup point saved" : "Pickup point added");
      navigate("/admin/locations");
    } catch (error) {
      const fields = getFieldErrors(error);
      setErrors({ name: fields.name, country: fields["address.country"], state: fields["address.state"], city: fields["address.city"] });
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  if (loadError) return <FormLoadError back="/admin/locations" backLabel="All pickup points" text={loadError} />;
  if (!form) return <PageLoader />;

  return (
    <FormPage back="/admin/locations" backLabel="All pickup points" title={isEdit ? "Edit pickup point" : "Add a pickup point"}
      text="An office where customers collect and return cars." onSubmit={submit} saving={saving} saveLabel={isEdit ? "Save changes" : "Add pickup point"}>
      <Section title="Name and address">
        <div className="space-y-5">
          <Input label="Name of this pickup point *" value={form.name} onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); setErrors((er) => ({ ...er, name: undefined })); }} error={errors.name} placeholder="Pune Hinjewadi" />
          <div className="max-w-sm">
            <Input label="Pincode" value={form.pincode} onChange={handlePincode} placeholder="411057" inputMode="numeric" autoComplete="off" list={pincodeListId}
              hint={lookingUp ? "Finding the place…" : pincodeNote || "Type the pincode and the state and city fill themselves."} />
            <datalist id={pincodeListId}>{pincodes.map((item) => <option key={item.pincode} value={item.pincode}>{item.area}</option>)}</datalist>
          </div>
          <PlacePicker value={form.place} onChange={handlePlace} errors={errors} />
        </div>
      </Section>

      {isEdit && (
        <Section title="Open or closed">
          <Switch label="Open for bookings" text="Turn it off when this office is closed." checked={form.active} onChange={(active) => setForm((f) => ({ ...f, active }))} />
        </Section>
      )}

      {timezones.length > 1 && (
        <More text="Chosen for you from the country.">
          <Select label="Local time" value={form.timezone} onChange={(e) => setForm((f) => ({ ...f, timezone: e.target.value }))} options={timezones.map((z) => ({ value: z, label: z.replaceAll("_", " ") }))} />
        </More>
      )}
    </FormPage>
  );
}
