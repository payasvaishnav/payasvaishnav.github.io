// Preparing a pasted or dropped file for upload.

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_WIDTH = 1600;
const SHRINKABLE = ["image/jpeg", "image/png", "image/webp"];

/** Re-drawing on a canvas shrinks the photo and drops its metadata, including location. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not process that image."))), "image/webp", 0.85),
  );
}

export async function prepareFile(file: File) {
  const blob = SHRINKABLE.includes(file.type) ? await shrink(file) : file;
  if (blob.size > MAX_BYTES) throw new Error(`${file.name} is over 5 MB. Host it elsewhere and link to it.`);

  const dot = file.name.lastIndexOf(".");
  const stem = (dot > 0 ? file.name.slice(0, dot) : file.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "file";
  // Some browsers can't write WebP and hand back PNG, so name it after what we got.
  const extension = SHRINKABLE.includes(file.type) ? blob.type.split("/")[1] : (file.name.slice(dot + 1) || "bin").toLowerCase();
  // The suffix stops a second "image.png" from replacing the first.
  const name = `${stem}-${Date.now().toString(36)}.${extension}`;

  return { blob, name, isImage: blob.type.startsWith("image/") };
}
