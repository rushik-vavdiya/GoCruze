import multer from "multer";
import { ApiError } from "../../utils/ApiError.js";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const documentTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (imageTypes.includes(file.mimetype)) {
      return cb(null, true);
    }
    cb(new ApiError(400, "Image must be JPG, PNG or WEBP"));
  },
});

const documentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (documentTypes.includes(file.mimetype)) {
      return cb(null, true);
    }
    cb(new ApiError(400, "File must be JPG, PNG, WEBP or PDF"));
  },
});

export const uploadSingleImage = imageUpload.single("image");
export const uploadManyImages = imageUpload.array("images", 10);
export const uploadDocumentFile = documentUpload.single("file");
export const uploadPapers = documentUpload.fields([
  { name: "licence", maxCount: 1 },
  { name: "idProof", maxCount: 1 },
]);
