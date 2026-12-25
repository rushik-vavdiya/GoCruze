import { api } from "./client.js";

const data = (request) => request.then((res) => res.data.data);

export const getTerms = () => data(api.get("/agreements/terms"));
export const saveTerms = (kind, sections) => data(api.put(`/agreements/terms/${kind}`, { sections }));
export const getMine = () => data(api.get("/agreements/mine")); // { items: { bookingId: state } }
export const getAgreements = (params) => data(api.get("/agreements", { params })); // { status?, kind?, search?, page? }
export const getAgreementStats = () => data(api.get("/agreements/stats"));
export const getAgreement = (bookingId) => data(api.get(`/agreements/booking/${bookingId}`));
export const getCompanySign = () => data(api.get("/agreements/company-signature")); // { company: { name, signature } | null }
export const saveCompanySign = (body) => data(api.put("/agreements/company-signature", body));
export const officeSign = (bookingId, body) => data(api.post(`/agreements/booking/${bookingId}/office-sign`, body)); // { name, signature }
export const customerSign = (bookingId, body) => data(api.post(`/agreements/booking/${bookingId}/customer-sign`, body)); // { method: "screen" | "paper", signature? }
