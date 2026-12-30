// Asks Cloudinary or Unsplash for a smaller, modern-format copy of an image.
// Other image addresses are returned unchanged.
export function imageUrl(url, width = 800) {
  if (url?.startsWith("https://images.unsplash.com/")) {
    const at = new URL(url);
    at.searchParams.set("auto", "format");
    if (!at.searchParams.has("fit")) at.searchParams.set("fit", "max");
    at.searchParams.set("w", Math.min(width, Number(at.searchParams.get("w")) || width)); // never larger than the saved address asks for
    return at.href;
  }
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) return url;
  if (url.includes("/image/upload/f_auto")) return url;
  return url.replace("/image/upload/", `/image/upload/f_auto,q_auto,w_${width},c_limit/`);
}

// The same photo in several widths, so the browser takes the one that fits the screen. sizes: how wide it is drawn.
export function imageSet(url, widths, sizes) {
  const src = imageUrl(url, widths.at(-1));
  return imageUrl(url, 1) === url ? { src } : { src, srcSet: widths.map((w) => `${imageUrl(url, w)} ${w}w`).join(", "), sizes };
}
