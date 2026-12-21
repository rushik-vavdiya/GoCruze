import { useEffect, useState } from "react";
import * as locationApi from "../../api/location.api.js";
import SearchSelect from "./SearchSelect.jsx";

let savedCountries = null;
const savedStates = {};
const savedCities = {};

async function loadCountries() {
  if (!savedCountries) {
    const result = await locationApi.getCountries();
    savedCountries = result.items;
  }
  return savedCountries;
}

async function loadStates(countryCode) {
  if (!savedStates[countryCode]) {
    const result = await locationApi.getStates(countryCode);
    savedStates[countryCode] = result.items;
  }
  return savedStates[countryCode];
}

async function loadCities(countryCode, stateCode) {
  const key = countryCode + "-" + stateCode;
  if (!savedCities[key]) {
    const result = await locationApi.getCities(countryCode, stateCode);
    savedCities[key] = result.items;
  }
  return savedCities[key];
}

function withCurrentValue(options, currentName) {
  if (!currentName) return options;
  const found = options.some((option) => option.label === currentName);
  if (found) return options;
  return [{ value: currentName, label: currentName }, ...options];
}

export default function PlacePicker({ value, onChange, errors = {}, columns = "sm:grid-cols-3" }) {
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);

  const country = countries.find((item) => item.name === value.country);
  const state = states.find((item) => item.name === value.state);

  useEffect(() => {
    loadCountries().then(setCountries).catch(() => setCountries([]));
  }, []);

  useEffect(() => {
    if (!country) {
      setStates([]);
      return;
    }
    loadStates(country.code).then(setStates).catch(() => setStates([]));
  }, [country?.code]);

  useEffect(() => {
    if (!country || !state) {
      setCities([]);
      return;
    }
    loadCities(country.code, state.code).then(setCities).catch(() => setCities([]));
  }, [country?.code, state?.code]);

  function pickCountry(name) {
    const picked = countries.find((item) => item.name === name);
    onChange({ country: name, state: "", city: "" }, { timezones: picked ? picked.timezones : [] });
  }

  function pickState(name) {
    onChange({ ...value, state: name, city: "" }, {});
  }

  function pickCity(name) {
    const picked = cities.find((item) => item.name === name);
    const extra = picked ? { coordinates: [picked.longitude, picked.latitude] } : {};
    onChange({ ...value, city: name }, extra);
  }

  const countryOptions = withCurrentValue(
    countries.map((item) => ({ value: item.name, label: item.name })),
    value.country
  );
  const stateOptions = withCurrentValue(
    states.map((item) => ({ value: item.name, label: item.name })),
    value.state
  );
  const cityOptions = withCurrentValue(
    cities.map((item) => ({ value: item.name, label: item.name })),
    value.city
  );

  return (
    <div className={`grid gap-4 ${columns}`}>
      <SearchSelect
        label="Country"
        value={value.country}
        onChange={pickCountry}
        options={countryOptions}
        placeholder="Search country"
        error={errors.country}
      />
      <SearchSelect
        label="State"
        value={value.state}
        onChange={pickState}
        options={stateOptions}
        placeholder={value.country ? "Search state" : "Choose country first"}
        disabled={!value.country}
        error={errors.state}
      />
      <SearchSelect
        label="City"
        value={value.city}
        onChange={pickCity}
        options={cityOptions}
        placeholder={value.state ? "Search city" : "Choose state first"}
        disabled={!value.state}
        error={errors.city}
      />
    </div>
  );
}
