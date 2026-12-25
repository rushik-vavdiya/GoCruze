import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { MapPin, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as carApi from "../../../api/car.api.js";
import Input from "../../../components/ui/Input.jsx";
import Button from "../../../components/ui/Button.jsx";
import Select from "../../../components/ui/Select.jsx";
import Textarea from "../../../components/ui/Textarea.jsx";
import Choice from "../../../components/ui/Choice.jsx";
import FieldLabel from "../../../components/ui/FieldLabel.jsx";
import UploadBox from "../../../components/ui/UploadBox.jsx";
import FormPage from "../../../components/admin/FormPage.jsx";
import PhotoTile from "../../../components/admin/PhotoTile.jsx";
import Section from "../../../components/admin/Section.jsx";
import PlacePicker from "../../../components/admin/PlacePicker.jsx";
import LocationFormModal from "../../../components/admin/LocationFormModal.jsx";
import { PageLoader } from "../../../components/Spinner.jsx";
import { getErrorMessage, getFieldErrors } from "../../../utils/errors.js";
import { imageUrl } from "../../../utils/image.js";
import { cleanPlate, isValidPlate, formatPlate } from "../../../utils/plate.js";
import NumberPlate from "../../../components/admin/NumberPlate.jsx";

const sections = [["car", "The car"], ["price", "Price"], ["photos", "Photos"], ["pickup", "Pickup point"], ["booking", "Can it be booked?"], ["details", "More details"]];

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
  { value: "available", label: "Ready" },
  { value: "maintenance", label: "In service" },
  { value: "unavailable", label: "Not available" },
  { value: "retired", label: "Retired" },
];

const availabilityOptions = [
  { value: "available", label: "Yes, open for booking", text: "Customers can book this car." },
  { value: "not_available", label: "No, not available", text: "Customers cannot book this car." },
  { value: "in_service", label: "No, it is in service", text: "Customers cannot book it until you change this." },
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
    errors.registration = "Please write the number plate";
  } else if (!isValidPlate(form.registration)) {
    errors.registration = "Enter a valid number plate, for example KA 01 AB 1234";
  }
  if (!form.make.trim()) errors.make = "Please write the company";
  if (!form.model.trim()) errors.model = "Please write the model";
  if (!form.year || Number(form.year) < 1990) errors.year = "Write the year, for example 2025";
  if (!form.seats || Number(form.seats) < 1) errors.seats = "Write how many seats";

  const pairs = [];
  plans.forEach((plan, index) => {
    if (!plan.rate || Number(plan.rate) <= 0) {
      errors[`plan${index}`] = "Write a price above 0";
    }
    const pair = plan.drivingOption + plan.pricingType;
    if (pairs.includes(pair)) {
      errors[`plan${index}`] = "You already have a price for this. Change who drives or how it is charged.";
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

  function pick(name, value) {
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

  const planErrors = (index) => errors[`plan${index}`];

  return (
    <>
      <FormPage back="/admin/cars" backLabel="All cars" title={isEdit ? form.displayName || "Edit car" : "Add a car"}
        text={isEdit ? "Change what you need, then press Save." : "Fields with a red star must be filled. You can add the rest later."}
        sections={sections} onSubmit={handleSubmit} saving={saving} saveLabel={isEdit ? "Save changes" : "Add car"}>
        <Section id="car" title="The car">
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="Number plate *" name="registration" value={form.registration} onChange={handleChange} error={errors.registration} placeholder="KA 01 AB 1234" maxLength={16} autoComplete="off" />
            <div className="flex items-end pb-1"><NumberPlate value={form.registration} size="lg" /></div>
            <Input label="Company *" name="make" value={form.make} onChange={handleChange} error={errors.make} placeholder="Maruti Suzuki" />
            <Input label="Model *" name="model" value={form.model} onChange={handleChange} error={errors.model} placeholder="Dzire" />
            <Input label="Year *" name="year" type="number" value={form.year} onChange={handleChange} error={errors.year} placeholder="2025" />
            <Input label="Seats *" name="seats" type="number" min="1" value={form.seats} onChange={handleChange} error={errors.seats} />
            <Choice label="Fuel *" value={form.fuel} onChange={(value) => pick("fuel", value)} options={fuelOptions} error={errors.fuel} className="sm:col-span-2" />
            <Choice label="Gears *" value={form.transmission} onChange={(value) => pick("transmission", value)} options={transmissionOptions} error={errors.transmission} className="sm:col-span-2" />
          </div>
        </Section>

        <Section id="price" title="Price" description="Add a price for each way a customer can rent this car.">
          <div className="space-y-4">
            {plans.map((plan, index) => {
              const daily = plan.pricingType === "daily", driver = plan.drivingOption === "driver";
              return (
                <div key={index} className="rounded-2xl border-2 border-stone-200 p-4 sm:p-5">
                  <div className="mb-4 flex min-h-11 items-center justify-between gap-3">
                    <h3 className="text-lg text-stone-900">{driver ? "With driver" : "Self drive"}, {daily ? "per day" : "per km"}</h3>
                    {plans.length > 1 && <Button variant="danger" size="sm" onClick={() => removePlan(index)}><Trash2 className="size-4" aria-hidden="true" /> Remove</Button>}
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Choice label="Who drives?" value={plan.drivingOption} onChange={(value) => changePlan(index, "drivingOption", value)} options={drivingOptions} />
                    <Choice label="Charged by" value={plan.pricingType} onChange={(value) => changePlan(index, "pricingType", value)} options={pricingOptions} />
                    <Input label={daily ? "Price for one day (₹) *" : "Price for one km (₹) *"} type="number" min="0" value={plan.rate} onChange={(e) => changePlan(index, "rate", e.target.value)} placeholder={daily ? "3500" : "15"} error={planErrors(index)} />
                    {!daily && <Input label="Lowest charge for a day (₹)" type="number" min="0" value={plan.minimum} onChange={(e) => changePlan(index, "minimum", e.target.value)} placeholder="2000" hint="Charged even if the car is driven very little." />}
                    {driver && <Input label="Driver allowance for a day (₹)" type="number" min="0" value={plan.allowance} onChange={(e) => changePlan(index, "allowance", e.target.value)} placeholder="700" hint="For the driver's food and stay." />}
                  </div>
                </div>
              );
            })}
            {plans.length < 4 && <Button variant="secondary" onClick={addPlan}><Plus className="size-5" aria-hidden="true" /> Add another price</Button>}
          </div>
        </Section>

        <Section id="photos" title="Photos" description="Up to 10 photos. The first one is shown in the list of cars.">
          {isEdit && oldImages.length > 0 && (
            <div className={`mb-5 ${newImages.length ? "opacity-50" : ""}`}>
              <FieldLabel as="p" className="mb-2">Photos on the website now</FieldLabel>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{oldImages.map((image) => <PhotoTile key={image.url} src={imageUrl(image.url, 400)} />)}</div>
            </div>
          )}
          {newImages.length > 0 && (
            <div className="mb-5">
              <FieldLabel as="p" className="mb-2">New photos</FieldLabel>
              {isEdit && oldImages.length > 0 && <p className="mb-3 rounded-xl bg-amber-100 px-4 py-3 text-sm text-stone-900">When you save, these take the place of all the photos above.</p>}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{newImages.map((image, index) => <PhotoTile key={image.preview} src={image.preview} onRemove={() => removeNewImage(index)} />)}</div>
            </div>
          )}
          <UploadBox label="Choose photos" hint="JPG, PNG or WEBP, up to 5 MB each" multiple onChange={handleImages} />
        </Section>

        <Section id="pickup" title="Pickup point" description="Where the customer collects this car.">
          <div className="space-y-5">
            <PlacePicker value={place} onChange={handlePlace} />
            <Select label="Pickup point" name="locationId" value={form.locationId} onChange={handleChange} options={locationOptions}
              placeholder={placeLocations.length === 0 ? "No pickup point in this place yet" : "Choose a pickup point"} error={errors.locationId} />
            <Button variant="secondary" onClick={() => setLocationModalOpen(true)}><MapPin className="size-5" aria-hidden="true" /> Add a new pickup point</Button>
          </div>
        </Section>

        <Section id="booking" title="Can customers book it?">
          <div className="space-y-6">
            <Choice label="Booking" value={form.availability} onChange={(value) => pick("availability", value)} options={availabilityOptions} />
            <Choice label="For your own records" value={form.status} onChange={(value) => pick("status", value)} options={statusOptions} hint="Helps you sort your list of cars. It does not stop bookings." />
          </div>
        </Section>

        <Section id="details" title="More details" description="You can leave these empty.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Select label="Car type" name="categoryId" value={form.categoryId} onChange={handleChange} options={categoryOptions} placeholder="No car type" hint={categories.length === 0 ? "No car types added yet." : ""} />
            <Input label="Colour" name="colour" value={form.colour} onChange={handleChange} placeholder="White" />
            <Input label="Name shown to customers" name="displayName" value={form.displayName} onChange={handleChange} error={errors.displayName} placeholder={`${form.make || "Maruti Suzuki"} ${form.model || "Dzire"}`} hint="Leave empty to use company and model." className="sm:col-span-2" />
            <Textarea label="Description" name="description" rows={4} value={form.description} onChange={handleChange} placeholder="A comfortable sedan for city and highway trips." className="sm:col-span-2" />
            <Input label="Features" name="features" value={form.features} onChange={handleChange} placeholder="AC, Bluetooth, GPS, Rear camera" hint="Put a comma between them." className="sm:col-span-2" />
            <Input label="Insurance ends on" name="insuranceExpiry" type="date" value={form.insuranceExpiry} onChange={handleChange} />
            <Input label="Registration (RC) ends on" name="registrationExpiry" type="date" value={form.registrationExpiry} onChange={handleChange} />
          </div>
        </Section>
      </FormPage>

      <LocationFormModal open={locationModalOpen} onClose={() => setLocationModalOpen(false)} defaults={place} onSaved={handleLocationSaved} />
    </>
  );
}
