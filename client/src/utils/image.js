// Asks Cloudinary for a smaller, modern-format copy of an image.
// Other image addresses are returned unchanged.
export function imageUrl(url, width = 800) {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) return url;
  if (url.includes("/image/upload/f_auto")) return url;
  return url.replace("/image/upload/", `/image/upload/f_auto,q_auto,w_${width},c_limit/`);
}
