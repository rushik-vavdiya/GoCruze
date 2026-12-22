import { api } from "./client.js";

function data(request) {
  return request.then((res) => res.data.data);
}

// Full cars the user saved
export const getWishlist = () => data(api.get("/users/me/wishlist"));
// Saves the car, or removes it if it was already saved. Returns { ids }
export const toggleWishlist = (carId) => data(api.put(`/users/me/wishlist/${carId}`));
