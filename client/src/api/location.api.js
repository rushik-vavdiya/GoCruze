import { api } from "./client.js";

function data(request) {
  return request.then((res) => res.data.data);
}

export const getLocations = (params) => data(api.get("/locations", { params }));
export const getLocation = (id) => data(api.get(`/locations/${id}`));
export const createLocation = (body) => data(api.post("/locations", body));
export const updateLocation = (id, body) => data(api.patch(`/locations/${id}`, body));
export const deleteLocation = (id) => data(api.delete(`/locations/${id}`));

export const getCountries = () => data(api.get("/places/countries"));
export const getStates = (countryCode) => data(api.get(`/places/countries/${countryCode}/states`));
export const getCities = (countryCode, stateCode) =>
  data(api.get(`/places/countries/${countryCode}/states/${stateCode}/cities`));

export const findPlaceByPincode = (pincode) => data(api.get(`/places/pincodes/${pincode}`));
export const findPincodesByCity = (state, city) => data(api.get("/places/pincodes", { params: { state, city } }));
