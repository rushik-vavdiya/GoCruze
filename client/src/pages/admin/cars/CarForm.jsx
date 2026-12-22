import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, ImagePlus, X, MapPin } from "lucide-react";
import toast from "react-hot-toast";
import * as carApi from "../../../api/car.api.js";
import Input from "../../../components/ui/Input.jsx";
import Button from "../../../components/ui/Button.jsx";
import Select from "../../../components/ui/Select.jsx";
import Section from "../../../components/admin/Section.jsx";
import PlacePicker from "../../../components/admin/PlacePicker.jsx";
import LocationFormModal from "../../../components/admin/LocationFormModal.jsx";
import { PageLoader } from "../../../components/Spinner.jsx";
import { getErrorMessage, getFieldErrors } from "../../../utils/errors.js";
import { cleanPlate, isValidPlate, formatPlate } from "../../../utils/plate.js";
import NumberPlate from "../../../components/admin/NumberPlate.jsx";

const fuelOptions = [
  { value: "petrol", label: "Petrol" },
  { value: "diesel", label: "Diesel" },
  { value: "cng", label: "CNG" },
  { value: "electric", label: "Electric" },
  { value: "hybrid", label: "Hybrid" },
];

const transmissionOptions = [
  { value: "manual", label: "Manual" },
  { value: "automatic", label: "Automatic" },
];

const statusOptions = [
  { value: "available", label: "Available" },
  { value: "maintenance", label: "Maintenance" },
  { value: "unavailable", label: "Unavailable" },
  { value: "retired", label: "Retired" },
];

const availabilityOptions = [
  { value: "available", label: "Available" },
  { value: "not_available", label: "Not available" },
  { value: "in_service", label: "In service" },
];

const drivingOptions = [
  { value: "self", label: "Self drive" },
  { value: "driver", label: "With driver" },
];

const pricingOptions = [
  { value: "daily", label: "Per day" },
  { value: "perKm", label: "Per km" },
];

const emptyForm = {
  registration: "",
  make: "",
  model: "",
  displayName: "",
  year: "",
  seats: "5",
  fuel: "petrol",
  transmission: "manual",
  colour: "",
  categoryId: "",
  locationId: "",
  status: "available",
  availability: "available",
  description: "",
  features: "",
  insuranceExpiry: "",
  registrationExpiry: "",
};

function matchesPlace(location, place) {
  if (place.country && location.address.country !== place.country) return false;
  if (place.state && location.address.state !== place.state) return false;
  if (place.city && location.address.city !== place.city) return false;
  return true;
}

const emptyPlan = { drivingOption: "self", pricingType: "daily", rate: "", minimum: "", allowance: "" };

function toDateInput(value) {
  if (!value) return "";
  return value.slice(0, 10);
}

function toPaise(rupees) {
  return Math.round(Number(rupees || 0) * 100);
}

function checkForm(form, plans) {
  const errors = {};

  if (!form.registration.trim()) {
    errors.registration = "Number plate is required";
  } else if (!isValidPlate(form.registration)) {
    errors.registration = "Enter a valid number plate, for example KA 01 AB 1234";
  }
  if (!form.make.trim()) errors.make = "Make is required";
  if (!form.model.trim()) errors.model = "Model is required";
  if (!form.year || Number(form.year) < 1990) errors.year = "Enter a valid year";
  if (!form.seats || Number(form.seats) < 1) errors.seats = "Enter number of seats";

  const pairs = [];
  plans.forEach((plan, index) => {
    if (!plan.rate || Number(plan.rate) <= 0) {
      errors[`plan${index}`] = "Enter a price above 0";
    }
    const pair = plan.drivingOption + plan.pricingType;
    if (pairs.includes(pair)) {
      errors[`plan${index}`] = "This plan is already added";
    }
    pairs.push(pair);
  });

  return errors;
}

export default function CarForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [plans, setPlans] = useState([emptyPlan]);
  const [oldImages, setOldImages] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [place, setPlace] = useState({ country: "India", state: "", city: "" });
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [categoryData, locationData] = await Promise.all([
          carApi.getCategories(),
          carApi.getLocations(),
        ]);
        setCategories(categoryData.items);
        setLocations(locationData.items);

        if (isEdit) {
          const { car } = await carApi.getCar(id);
          setForm({
            registration: formatPlate(car.registration),
            make: car.make,
            model: car.model,
            displayName: car.displayName,
            year: String(car.year),
            seats: String(car.seats),
            fuel: car.fuel,
            transmission: car.transmission,
            colour: car.colour || "",
            categoryId: car.categoryId?._id || "",
            locationId: car.locationId?._id || "",
            status: car.status,
            availability: car.availability || "available",
            description: car.description || "",
            features: (car.features || []).join(", "),
            insuranceExpiry: toDateInput(car.insuranceExpiry),
            registrationExpiry: toDateInput(car.registrationExpiry),
          });
          setPlans(
            car.plans.length
              ? car.plans.map((plan) => ({
                  drivingOption: plan.drivingOption,
                  pricingType: plan.pricingType,
                  rate: String(plan.ratePaise / 100),
                  minimum: plan.minimumBlockPaise ? String(plan.minimumBlockPaise / 100) : "",
                  allowance: plan.allowancePaise ? String(plan.allowancePaise / 100) : "",
                }))
              : [emptyPlan]
          );
          setOldImages(car.images);
          if (car.locationId?.address) {
            setPlace({
              country: car.locationId.address.country,
              state: car.locationId.address.state,
              city: car.locationId.address.city,
            });
          }
        }
      } catch (error) {
        toast.error(getErrorMessage(error));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, isEdit]);

  function handleChange(event) {
    const { name } = event.target;
    let value = event.target.value;
    if (name === "registration") {
      value = value.toUpperCase();
    }
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: "" });
  }

  function handlePlace(newPlace) {
    setPlace(newPlace);

    const current = locations.find((item) => item._id === form.locationId);
    if (current && !matchesPlace(current, newPlace)) {
      setForm({ ...form, locationId: "" });
    }
  }

  function handleLocationSaved(location) {
    setLocations([...locations, location]);
    setForm({ ...form, locationId: location._id });
    setPlace({
      country: location.address.country,
      state: location.address.state,
      city: location.address.city,
    });
  }

  function changePlan(index, name, value) {
    const updated = plans.map((plan, i) => (i === index ? { ...plan, [name]: value } : plan));
    setPlans(updated);
    setErrors({ ...errors, [`plan${index}`]: "" });
  }

  function addPlan() {
    setPlans([...plans, { ...emptyPlan }]);
  }

  function removePlan(index) {
    setPlans(plans.filter((plan, i) => i !== index));
  }

  function handleImages(event) {
    const files = Array.from(event.target.files);
    const total = newImages.length + files.length;

    if (total > 10) {
      toast.error("You can upload up to 10 images");
      return;
    }

    const images = files.map((file) => ({ file, preview: URL.createObjectURL(file) }));
    setNewImages([...newImages, ...images]);
    event.target.value = "";
  }

  function removeNewImage(index) {
    URL.revokeObjectURL(newImages[index].preview);
    setNewImages(newImages.filter((image, i) => i !== index));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const formErrors = checkForm(form, plans);
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      toast.error("Please fix the highlighted fields");
      return;
    }

    const data = new FormData();
    const displayName = form.displayName.trim() || `${form.make.trim()} ${form.model.trim()}`;
    data.append("displayName", displayName);

    const skipWhenEmpty = ["categoryId", "locationId", "insuranceExpiry", "registrationExpiry"];
    for (const key of Object.keys(form)) {
      if (key === "displayName") continue;
      if (form[key] === "" && skipWhenEmpty.includes(key)) continue;
      if (key === "registration") {
        data.append(key, cleanPlate(form[key]));
        continue;
      }
      data.append(key, form[key]);
    }

    const planData = plans.map((plan) => ({
      drivingOption: plan.drivingOption,
      pricingType: plan.pricingType,
      ratePaise: toPaise(plan.rate),
      minimumBlockPaise: plan.pricingType === "perKm" ? toPaise(plan.minimum) : 0,
      allowancePaise: plan.drivingOption === "driver" ? toPaise(plan.allowance) : 0,
    }));
    data.append("plans", JSON.stringify(planData));

    newImages.forEach((image) => data.append("images", image.file));

    setSaving(true);
    try {
      if (isEdit) {
        await carApi.updateCar(id, data);
        toast.success("Car updated");
      } else {
        await carApi.createCar(data);
        toast.success("Car added");
      }
      navigate("/admin/cars");
    } catch (error) {
      setErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <PageLoader />;
  }

  const categoryOptions = categories.map((item) => ({ value: item._id, label: item.name }));
  const placeLocations = locations.filter((item) => matchesPlace(item, place));
  const locationOptions = placeLocations.map((item) => ({ value: item._id, label: item.name }));

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Link to="/admin/cars" className="inline-flex min-h-11 items-center gap-1.5 text-[13px] text-stone-500 hover:text-stone-900">
        <ArrowLeft className="size-3.5" />
        Back to cars
      </Link>

      <div className="mt-3 flex flex-col gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl leading-tight tracking-tight text-stone-900 sm:text-5xl">{isEdit ? "Edit car" : "Add a new car"}</h1>
          <p className="mt-1 text-sm text-stone-500">
            {isEdit ? `Update the details of ${form.displayName}.` : "Fill in the details below. Fields with * are required."}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => navigate("/admin/cars")}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {isEdit ? "Save changes" : "Add car"}
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section title="Basic details" description="How this car is identified.">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <div className="grid items-start gap-4 sm:grid-cols-[1fr_auto]">
                  <Input
                    label="Number plate *"
                    name="registration"
                    value={form.registration}
                    onChange={handleChange}
                    error={errors.registration}
                    placeholder="KA 01 AB 1234"
                    hint="The registration number on the car's plate. Spaces and dashes are fine."
                    maxLength={16}
                    autoComplete="off"
                  />
                  <div className="sm:pt-7">
                    <NumberPlate value={form.registration} size="lg" />
                  </div>
                </div>
              </div>
              <Input label="Make *" name="make" value={form.make} onChange={handleChange} error={errors.make} placeholder="Maruti Suzuki" />
              <Input label="Model *" name="model" value={form.model} onChange={handleChange} error={errors.model} placeholder="Dzire" />
              <Input
                label="Display name"
                name="displayName"
                value={form.displayName}
                onChange={handleChange}
                error={errors.displayName}
                placeholder={`${form.make || "Maruti Suzuki"} ${form.model || "Dzire"}`}
                hint="Leave empty to use make and model"
                className="sm:col-span-2"
              />
            </div>
          </Section>

          <Section title="Specifications">
            <div className="grid gap-4 sm:grid-cols-3">
              <Input label="Year *" name="year" type="number" value={form.year} onChange={handleChange} error={errors.year} placeholder="2025" />
              <Input label="Seats *" name="seats" type="number" min="1" value={form.seats} onChange={handleChange} error={errors.seats} />
              <Input label="Colour" name="colour" value={form.colour} onChange={handleChange} placeholder="White" />
              <Select label="Fuel *" name="fuel" value={form.fuel} onChange={handleChange} options={fuelOptions} error={errors.fuel} />
              <Select
                label="Transmission *"
                name="transmission"
                value={form.transmission}
                onChange={handleChange}
                options={transmissionOptions}
                error={errors.transmission}
              />
            </div>
          </Section>

          <Section title="Pricing plans" description="Add one row for each way this car can be rented. Add both a per day plan and a per km plan so the customer can choose between them. Prices are in rupees.">
            <div className="space-y-3">
              {plans.map((plan, index) => (
                <div key={index} className="rounded-md border border-stone-200 bg-stone-50/60 p-4">
                  <div className="grid gap-3 sm:grid-cols-4">
                    <Select
                      label="Driving"
                      value={plan.drivingOption}
                      onChange={(e) => changePlan(index, "drivingOption", e.target.value)}
                      options={drivingOptions}
                    />
                    <Select
                      label="Billing"
                      value={plan.pricingType}
                      onChange={(e) => changePlan(index, "pricingType", e.target.value)}
                      options={pricingOptions}
                    />
                    <Input
                      label={plan.pricingType === "daily" ? "Price per day (₹)" : "Price per km (₹)"}
                      type="number"
                      min="0"
                      value={plan.rate}
                      onChange={(e) => changePlan(index, "rate", e.target.value)}
                      placeholder={plan.pricingType === "daily" ? "3500" : "15"}
                    />
                    {plan.pricingType === "perKm" ? (
                      <Input
                        label="Minimum per day (₹)"
                        type="number"
                        min="0"
                        value={plan.minimum}
                        onChange={(e) => changePlan(index, "minimum", e.target.value)}
                        placeholder="2000"
                      />
                    ) : (
                      <div className="hidden sm:block" />
                    )}
                    {plan.drivingOption === "driver" && (
                      <Input
                        label="Driver allowance per day (₹)"
                        type="number"
                        min="0"
                        value={plan.allowance}
                        onChange={(e) => changePlan(index, "allowance", e.target.value)}
                        placeholder="700"
                        className="sm:col-span-2"
                      />
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <p className="text-xs text-red-700">{errors[`plan${index}`]}</p>
                    {plans.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePlan(index)}
                        className="inline-flex min-h-11 items-center gap-1 text-xs text-stone-500 hover:text-red-700"
                      >
                        <Trash2 className="size-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {plans.length < 4 && (
              <button
                type="button"
                onClick={addPlan}
                className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-stone-700 hover:text-stone-900"
              >
                <Plus className="size-4" />
                Add another plan
              </button>
            )}
          </Section>

          <Section title="Description and features">
            <div className="space-y-4">
              <div>
                <label htmlFor="description" className="mb-1.5 block text-[13px] font-medium text-stone-700">
                  Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  rows={4}
                  value={form.description}
                  onChange={handleChange}
                  placeholder="A comfortable sedan for city and highway trips."
                  className="block w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 hover:border-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10"
                />
              </div>
              <Input
                label="Features"
                name="features"
                value={form.features}
                onChange={handleChange}
                placeholder="AC, Bluetooth, GPS, Rear camera"
                hint="Separate each feature with a comma"
              />
            </div>
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Status and category">
            <div className="space-y-4">
              <Select label="Status" name="status" value={form.status} onChange={handleChange} options={statusOptions} />
              <Select
                label="Booking availability"
                name="availability"
                value={form.availability}
                onChange={handleChange}
                options={availabilityOptions}
                hint="Only “Available” cars can be booked."
              />
              <Select
                label="Category"
                name="categoryId"
                value={form.categoryId}
                onChange={handleChange}
                options={categoryOptions}
                placeholder="No category"
                hint={categories.length === 0 ? "No categories added yet" : ""}
              />
            </div>
          </Section>

          <Section title="Pickup location" description="Choose the place first, then the branch.">
            <div className="space-y-4">
              <PlacePicker value={place} onChange={handlePlace} columns="grid-cols-1" />
              <Select
                label="Branch"
                name="locationId"
                value={form.locationId}
                onChange={handleChange}
                options={locationOptions}
                placeholder={placeLocations.length === 0 ? "No branch in this place" : "Choose branch"}
                error={errors.locationId}
              />
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-stone-700 hover:text-stone-900"
              >
                <MapPin className="size-4" />
                Add a new branch here
              </button>
            </div>
          </Section>

          <Section title="Photos" description="JPG, PNG or WEBP. Up to 10 photos, 5 MB each.">
            {isEdit && oldImages.length > 0 && (
              <div className="mb-4">
                <p className="mb-2 text-xs font-medium text-stone-500">Current photos</p>
                <div className="grid grid-cols-3 gap-2">
                  {oldImages.map((image) => (
                    <img key={image.url} src={image.url} alt="" className="aspect-[4/3] w-full rounded object-cover" />
                  ))}
                </div>
                {newImages.length > 0 && (
                  <p className="mt-2 text-xs text-amber-800">The new photos below will replace these when you save.</p>
                )}
              </div>
            )}

            {newImages.length > 0 && (
              <div className="mb-3 grid grid-cols-3 gap-2">
                {newImages.map((image, index) => (
                  <div key={image.preview} className="relative">
                    <img src={image.preview} alt="" className="aspect-[4/3] w-full rounded object-cover" />
                    <button
                      type="button"
                      onClick={() => removeNewImage(index)}
                      className="absolute top-1 right-1 rounded bg-stone-900/80 p-0.5 text-white hover:bg-stone-900"
                      aria-label="Remove photo"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-stone-300 px-4 py-6 text-center transition hover:border-stone-400 hover:bg-stone-50">
              <ImagePlus className="size-6 text-stone-400" />
              <span className="mt-2 text-sm font-medium text-stone-700">Choose photos</span>
              <span className="text-xs text-stone-500">Click to select files</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleImages} className="sr-only" />
            </label>
          </Section>

          <Section title="Papers">
            <div className="space-y-4">
              <Input label="Insurance expiry" name="insuranceExpiry" type="date" value={form.insuranceExpiry} onChange={handleChange} />
              <Input
                label="Registration expiry"
                name="registrationExpiry"
                type="date"
                value={form.registrationExpiry}
                onChange={handleChange}
              />
            </div>
          </Section>
        </div>
      </div>

      <div className="sticky bottom-4 z-10 mt-8 flex items-center justify-between gap-3 rounded-full bg-stone-900 px-3 py-2.5 pl-6 text-white shadow-xl">
        <p className="hidden text-sm text-stone-300 sm:block">{isEdit ? "Save your changes when you are done." : "Check the details, then add the car."}</p>
        <div className="ml-auto flex gap-2">
          <Button variant="ghost" onClick={() => navigate("/admin/cars")} className="!text-white hover:!bg-white/10">Cancel</Button>
          <Button type="submit" variant="accent" loading={saving}>{isEdit ? "Save changes" : "Add car"}</Button>
        </div>
      </div>

      <LocationFormModal
        open={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        defaults={place}
        onSaved={handleLocationSaved}
      />
    </form>
  );
}
