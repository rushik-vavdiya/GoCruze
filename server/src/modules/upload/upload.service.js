import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { deleteImage } from "../../config/cloudinary.js";
import { ApiError } from "../../utils/ApiError.js";

const folders = ["uploads", "cars", "categories", "locations", "drivers", "documents", "trips"];

function cleanName(name) {
  return path
    .parse(name || "")
    .name.toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function uploadImage(file, fileName, folder = "uploads") {
  const options = {
    folder: folders.includes(folder) ? folder : "uploads",
    filename_override: cleanName(fileName || file.originalname) || "image",
    use_filename: true,
    unique_filename: true,
    resource_type: "auto",
  };

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) {
        return reject(new ApiError(502, "Image upload failed. Please try again."));
      }
      resolve({ url: result.secure_url, publicId: result.public_id });
    });
    stream.end(file.buffer);
  });
}

export async function uploadImages(files = [], fileName, folder = "uploads") {
  const images = [];
  for (const file of files) {
    images.push(await uploadImage(file, fileName, folder));
  }
  return images;
}

export async function deleteImages(images = []) {
  for (const image of images) {
    await deleteImage(image.publicId);
  }
}

export const uploadFile = uploadImage;
