import { api } from "./client.js";

function data(request) {
  return request.then((res) => res.data.data);
}

// key is "helicopter" or "convoy". content is null until the admin saves something.
export const getPage = (key) => data(api.get(`/pages/${key}`));
export const savePage = (key, content) => data(api.put(`/pages/${key}`, content));
export const resetPage = (key) => data(api.delete(`/pages/${key}`));
