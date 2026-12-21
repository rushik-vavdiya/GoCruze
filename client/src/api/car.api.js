import { api } from "./client.js";

function data(request) {
  return request.then((res) => res.data.data);
}

export const getCars = (params) => data(api.get("/cars", { params }));
export const getCar = (id) => data(api.get(`/cars/${id}`));
export const createCar = (formData) => data(api.post("/cars", formData));
export const updateCar = (id, formData) => data(api.patch(`/cars/${id}`, formData));
export const deleteCar = (id) => data(api.delete(`/cars/${id}`));

export const getCategories = () => data(api.get("/categories"));
export const getLocations = () => data(api.get("/locations"));
export const getDrivers = (params) => data(api.get("/drivers", { params }));
