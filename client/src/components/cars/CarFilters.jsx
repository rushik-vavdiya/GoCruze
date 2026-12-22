import { SteeringWheel, User, X } from "lucide-react";
import Select from "../ui/Select.jsx";
import { capitalize, fuels, seatOptions, transmissions } from "./filterOptions.js";

const drivingOptions = [
  { id: "", label: "Any", icon: null },
  { id: "self", label: "Self drive", icon: SteeringWheel },
  { id: "driver", label: "With driver", icon: User },
];

// Filter controls for the car list. `filters` holds current values, `onChange(key, value)` updates one.
export default function CarFilters({ filters, categories, locations, onChange, onClear, activeCount }) {
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-xs font-medium tracking-wider text-stone-500 uppercase">Driving option</p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Driving option">
          {drivingOptions.map(({ id, label, icon: Icon }) => (
            <button
              key={id || "any"}
              type="button"
              onClick={() => onChange("drive", id)}
              aria-pressed={filters.drive === id}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition ${
                filters.drive === id ? "bg-stone-900 text-white" : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              {Icon && <Icon className="size-3.5" aria-hidden="true" />} {label}
            </button>
          ))}
        </div>
      </div>

      <Select
        label="Category"
        value={filters.category}
        onChange={(e) => onChange("category", e.target.value)}
        placeholder="All categories"
        options={categories.map((category) => ({ value: category._id, label: category.name }))}
      />

      <Select
        label="Pickup location"
        value={filters.location}
        onChange={(e) => onChange("location", e.target.value)}
        placeholder="All locations"
        options={locations.map((location) => ({
          value: location._id,
          label: `${location.name}${location.address?.city ? `, ${location.address.city}` : ""}`,
        }))}
      />

      <Select
        label="Fuel"
        value={filters.fuel}
        onChange={(e) => onChange("fuel", e.target.value)}
        placeholder="All fuels"
        options={fuels.map((fuel) => ({ value: fuel, label: capitalize(fuel) }))}
      />

      <Select
        label="Transmission"
        value={filters.transmission}
        onChange={(e) => onChange("transmission", e.target.value)}
        placeholder="Any transmission"
        options={transmissions.map((item) => ({ value: item, label: capitalize(item) }))}
      />

      <Select
        label="Seats"
        value={filters.seats}
        onChange={(e) => onChange("seats", e.target.value)}
        placeholder="Any number of seats"
        options={seatOptions}
      />

      {activeCount > 0 && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-stone-600 underline-offset-4 transition hover:text-stone-900 hover:underline"
        >
          <X className="size-4" aria-hidden="true" /> Clear all filters
        </button>
      )}
    </div>
  );
}
