import { api } from "./client.js";

function data(request) {
  return request.then((res) => res.data.data);
}

export const getReviews = (params) => data(api.get("/reviews", { params }));
export const getMyReview = () => data(api.get("/reviews/me"));
export const createReview = (body) => data(api.post("/reviews", body));
export const updateReview = (id, body) => data(api.patch(`/reviews/${id}`, body));
export const deleteReview = (id) => data(api.delete(`/reviews/${id}`));
