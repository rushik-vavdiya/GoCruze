import { api } from "./client.js";

// { cars, locations, trips, rating, reviews } for the home page
export const getStats = () => api.get("/stats").then((res) => res.data.data);
