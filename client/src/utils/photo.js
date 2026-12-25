// Phone photos are often 5 to 12 MB. This makes them small enough to send with a weak signal, and still sharp enough to read a meter or a bill.
const MAX_SIDE = 1600;

export async function shrinkPhoto(file) {
  let picture;
  try {
    picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This photo cannot be opened. Please take a new one or choose a JPG.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height));
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(picture.width * scale), height: Math.round(picture.height * scale) });
  canvas.getContext("2d").drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const blob = await new Promise((done) => canvas.toBlob(done, "image/jpeg", 0.82));
  if (!blob) throw new Error("This photo cannot be used. Please take a new one.");
  return new File([blob], "photo.jpg", { type: "image/jpeg" });
}

// Can somebody read this photo? Returns a warning, or "" when it looks fine. It only warns: the person can still send it.
export async function photoWarning(file) {
  try {
    const picture = await createImageBitmap(file), scale = Math.min(1, 640 / Math.max(picture.width, picture.height));
    if (Math.max(picture.width, picture.height) < 400) return "This photo is very small. Please take a bigger one.";
    const w = Math.round(picture.width * scale), h = Math.round(picture.height * scale), canvas = Object.assign(document.createElement("canvas"), { width: w, height: h }), pen = canvas.getContext("2d", { willReadFrequently: true });
    pen.drawImage(picture, 0, 0, w, h);
    picture.close();
    const data = pen.getImageData(0, 0, w, h).data, grey = new Float32Array(w * h);
    let bright = 0;
    for (let i = 0; i < grey.length; i++) { grey[i] = 0.3 * data[i * 4] + 0.59 * data[i * 4 + 1] + 0.11 * data[i * 4 + 2]; if (grey[i] > 70) bright++; }
    if (bright < grey.length * 0.01) return "This photo is too dark. Please use more light.";
    // Sharp numbers have hard edges. The sharpest part of the picture counts, because the background may be soft.
    let best = 0;
    const tw = Math.floor(w / 6), th = Math.floor(h / 6);
    for (let ty = 0; ty < 6; ty++) for (let tx = 0; tx < 6; tx++) {
      let sum = 0, square = 0, n = 0;
      for (let y = Math.max(1, ty * th); y < Math.min(h - 1, (ty + 1) * th); y++) for (let x = Math.max(1, tx * tw); x < Math.min(w - 1, (tx + 1) * tw); x++) {
        const i = y * w + x, edge = 4 * grey[i] - grey[i - 1] - grey[i + 1] - grey[i - w] - grey[i + w];
        sum += edge; square += edge * edge; n++;
      }
      if (n) best = Math.max(best, square / n - (sum / n) ** 2);
    }
    return best < 60 ? "This photo is not sharp. Hold the phone still and take it again." : "";
  } catch { return ""; } // shrinkPhoto says it when the photo cannot be opened
}

// { km: 10, image: File } becomes a form that can be sent. Empty values are left out.
export function toForm(values) {
  const form = new FormData();
  for (const [key, value] of Object.entries(values)) if (value !== undefined && value !== null && value !== "") form.append(key, value);
  return form;
}
