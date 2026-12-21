import multer from "multer";
import { ApiError } from "../utils/ApiError.js";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Keeps the file in memory, then we send it to Cloudinary
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (req, file, cb) => {
    if (IMAGE_TYPES.includes(file.mimetype)) return cb(null, true);
    cb(new ApiError(400, "Profile image must be JPG, PNG or WEBP"));
  },
});

// Optional single image in the "avatar" field
export const uploadAvatar = upload.single("avatar");
