import { Country, State, City } from "country-state-city";
import { ApiError } from "../../utils/ApiError.js";

export function getCountries() {
  const countries = Country.getAllCountries();

  return countries.map((country) => ({
    code: country.isoCode,
    name: country.name,
    timezones: (country.timezones || []).map((zone) => zone.zoneName),
  }));
}

export function getStates(countryCode) {
  const country = Country.getCountryByCode(countryCode);
  if (!country) {
    throw new ApiError(404, "Country not found");
  }

  const states = State.getStatesOfCountry(countryCode);
  return states.map((state) => ({
    code: state.isoCode,
    name: state.name,
  }));
}

export function getCities(countryCode, stateCode) {
  const state = State.getStateByCodeAndCountry(stateCode, countryCode);
  if (!state) {
    throw new ApiError(404, "State not found");
  }

  const cities = City.getCitiesOfState(countryCode, stateCode);
  return cities.map((city) => ({
    name: city.name,
    latitude: Number(city.latitude),
    longitude: Number(city.longitude),
  }));
}
