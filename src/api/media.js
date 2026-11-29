import { apiRequest } from "./client.js";

const MAX_SOURCE_SIZE = 20 * 1024 * 1024;
const MAX_WEBP_SIZE = 8 * 1024 * 1024;
const MAX_PIXELS = 25_000_000;

export async function uploadPhoto(token, file) {
  if (!file || file.size === 0 || file.size > MAX_SOURCE_SIZE) {
    throw new Error("Choose an image smaller than 20 MB.");
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPEG, PNG, or WebP photo.");
  }

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
    if (bitmap.width * bitmap.height > MAX_PIXELS) {
      throw new Error("The image dimensions are too large.");
    }

    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image conversion is not supported by this browser.");
    context.drawImage(bitmap, 0, 0);

    let converted;
    for (const quality of [0.86, 0.72, 0.58]) {
      converted = await canvasToWebp(canvas, quality);
      if (converted.size <= MAX_WEBP_SIZE) break;
    }
    if (converted.size > MAX_WEBP_SIZE) {
      throw new Error("The converted WebP image is larger than 8 MB.");
    }

    const safeBaseName = (file.name || "photo")
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 60) || "photo";
    const formData = new FormData();
    formData.append("file", converted, `${safeBaseName}.webp`);
    return await apiRequest("/admin/media", { token, method: "POST", body: formData });
  } catch (error) {
    if (error instanceof Error) throw error;
    throw new Error("The selected image could not be converted to WebP.");
  } finally {
    if (bitmap) bitmap.close();
  }
}

function canvasToWebp(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob || blob.type !== "image/webp") {
        reject(new Error("This browser cannot convert photos to WebP."));
      } else {
        resolve(blob);
      }
    }, "image/webp", quality);
  });
}
