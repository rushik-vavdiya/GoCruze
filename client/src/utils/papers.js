import { shrinkPhoto } from "./photo.js";

// The papers of a self drive booking. They are sent with every booking and not saved for the next one.
export const PAPERS = [["licence", "Driving licence", "Front side, easy to read"], ["idProof", "Photo ID", "Aadhaar, passport or voter ID"]];

// Phone photos are made small, a PDF stays as it is
export const smallPaper = async (file) => (file.type === "application/pdf" ? file : shrinkPhoto(file));
