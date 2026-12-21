import { api } from "./client.js";

function data(request) {
  return request.then((res) => res.data.data);
}

// formData: licenceNumber, licenceExpiry, locationId, experienceYears, file
export const applyAsDriver = (formData) => data(api.post("/drivers/apply", formData));
// Rejects with 404 when the user has not applied yet
export const getMyApplication = () => data(api.get("/drivers/me"));
