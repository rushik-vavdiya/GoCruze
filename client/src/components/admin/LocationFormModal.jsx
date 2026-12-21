import { useEffect, useId, useState } from "react";
import toast from "react-hot-toast";
import * as locationApi from "../../api/location.api.js";
import Modal from "../ui/Modal.jsx";
import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";
import Select from "../ui/Select.jsx";
import PlacePicker from "./PlacePicker.jsx";
import { getErrorMessage, getFieldErrors } from "../../utils/errors.js";

const emptyPlace = { country: "India", state: "", city: "" };

function startForm(location, defaults) {
  if (location) {
    return {
      name: location.name,
      place: {
        country: location.address.country,
        state: location.address.state,
        city: location.address.city,
      },
      pincode: location.address.pincode || "",
      timezone: location.timezone || "Asia/Kolkata",
      active: location.active,
      coordinates: location.coordinates || null,
    };
  }

  return {
    name: "",
    place: { ...emptyPlace, ...defaults },
    pincode: "",
    timezone: "Asia/Kolkata",
    active: true,
    coordinates: null,
  };
}

export default function LocationFormModal({ open, onClose, location, defaults, onSaved }) {
  const isEdit = Boolean(location);
  const [form, setForm] = useState(startForm(location, defaults));
  const [timezones, setTimezones] = useState(["Asia/Kolkata"]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [pincodes, setPincodes] = useState([]);
  const [pincodeNote, setPincodeNote] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const pincodeListId = useId();

  useEffect(() => {
    if (open) {
      const start = startForm(location, defaults);
      setForm(start);
      setTimezones([start.timezone]);
      setErrors({});
      setPincodes([]);
      setPincodeNote("");
    }
  }, [open, location]);

  useEffect(() => {
    if (!open) return;
    loadPincodeSuggestions(form.place, false);
  }, [open]);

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
    setForm({ ...form, pincode: value });
    setPincodeNote("");

    if (value.length !== 6) return;

    const known = pincodes.find((item) => item.pincode === value);
    if (known) {
      setPincodeNote(known.area);
      return;
    }

    setLookingUp(true);
    try {
      const { place } = await locationApi.findPlaceByPincode(value);
      setForm((current) => ({
        ...current,
        pincode: value,
        place: { country: place.country, state: place.state, city: place.city },
        coordinates: place.coordinates || current.coordinates,
        timezone: "Asia/Kolkata",
      }));
      setTimezones(["Asia/Kolkata"]);
      setErrors({ ...errors, country: "", state: "", city: "" });
      setPincodeNote(`${place.city}, ${place.state} · ${place.areas.slice(0, 3).join(", ")}`);
      loadPincodeSuggestions({ country: place.country, state: place.state, city: place.city }, false);
    } catch (error) {
      setPincodeNote(getErrorMessage(error));
    } finally {
      setLookingUp(false);
    }
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: "" });
  }

  function handlePlace(place, extra) {
    const updated = { ...form, place };

    if (extra.timezones && extra.timezones.length > 0) {
      setTimezones(extra.timezones);
      updated.timezone = extra.timezones[0];
    }
    if (extra.coordinates) {
      updated.coordinates = extra.coordinates;
    }
    if (place.city !== form.place.city && !extra.coordinates) {
      updated.coordinates = null;
    }

    if (place.city !== form.place.city) {
      updated.pincode = "";
      setPincodeNote("");
    }

    setForm(updated);
    setErrors({ ...errors, country: "", state: "", city: "" });

    if (place.city && place.city !== form.place.city) {
      loadPincodeSuggestions(place, true);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    event.stopPropagation();

    const newErrors = {};
    if (!form.name.trim()) newErrors.name = "Name is required";
    if (!form.place.country) newErrors.country = "Please choose a country";
    if (!form.place.state) newErrors.state = "Please choose a state";
    if (!form.place.city) newErrors.city = "Please choose a city";
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const body = {
      name: form.name.trim(),
      address: {
        country: form.place.country,
        state: form.place.state,
        city: form.place.city,
        pincode: form.pincode.trim(),
      },
      timezone: form.timezone,
      active: form.active,
    };
    if (form.coordinates) {
      body.coordinates = form.coordinates;
    }

    setSaving(true);
    try {
      let result;
      if (isEdit) {
        result = await locationApi.updateLocation(location._id, body);
        toast.success("Location updated");
      } else {
        result = await locationApi.createLocation(body);
        toast.success("Location added");
      }
      onSaved(result.location);
      onClose();
    } catch (error) {
      const fields = getFieldErrors(error);
      setErrors({
        name: fields.name,
        country: fields["address.country"],
        state: fields["address.state"],
        city: fields["address.city"],
      });
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  const timezoneOptions = timezones.map((zone) => ({ value: zone, label: zone }));

  return (
    <Modal open={open} onClose={onClose} labelledBy="location-form-title" width="max-w-[600px]">
      <h2 id="location-form-title" className="text-lg font-semibold text-stone-900">
        {isEdit ? "Edit location" : "Add a location"}
      </h2>
      <p className="mt-1 text-sm text-stone-500">A branch where customers pick up and return cars.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <Input
          label="Location name *"
          name="name"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
          placeholder="Pune Hinjewadi"
        />

        <PlacePicker value={form.place} onChange={handlePlace} errors={errors} />

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Input
              label="Pincode"
              name="pincode"
              value={form.pincode}
              onChange={handlePincode}
              placeholder="411057"
              inputMode="numeric"
              autoComplete="off"
              list={pincodeListId}
              hint={lookingUp ? "Finding place..." : pincodeNote || "Type a pincode to fill state and city"}
            />
            <datalist id={pincodeListId}>
              {pincodes.map((item) => (
                <option key={item.pincode} value={item.pincode}>
                  {item.area}
                </option>
              ))}
            </datalist>
          </div>
          <Select
            label="Timezone"
            name="timezone"
            value={form.timezone}
            onChange={handleChange}
            options={timezoneOptions}
            hint="Set from the country."
            className="sm:col-span-2"
          />
        </div>

        {isEdit && (
          <label className="flex items-center gap-2.5 text-sm text-stone-700">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              className="size-4 rounded border-stone-300 accent-stone-900"
            />
            Open for bookings
          </label>
        )}

        <div className="flex justify-end gap-2 border-t border-stone-100 pt-5">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {isEdit ? "Save changes" : "Add location"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
