/* Photos from someone's device. They're redrawn, which leaves out where they were taken. */

/** Opens a photo, no larger than it needs to be. Throws if it isn't one. */
export const openPhoto = async (file: File, largest: number): Promise<ImageBitmap> => {
  const whole = await createImageBitmap(file);
  const scale = largest / Math.max(whole.width, whole.height);
  if (scale >= 1) return whole;
  return createImageBitmap(whole, {
    resizeWidth: Math.max(1, Math.round(whole.width * scale)),
    resizeHeight: Math.max(1, Math.round(whole.height * scale)),
    resizeQuality: "high",
  });
};

/** Which square of a photo to show: its middle, as a share of each side, and how close. */
export interface Crop {
  x: number;
  y: number;
  zoom: number;
}

export const MAX_ZOOM = 4;

interface Size {
  width: number;
  height: number;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Keeps the square inside the photo. */
export const fitCrop = ({ width, height }: Size, { x, y, zoom }: Crop): Crop => {
  const closer = clamp(zoom, 1, MAX_ZOOM);
  const half = Math.min(width, height) / closer / 2;
  return {
    x: clamp(x, half / width, 1 - half / width),
    y: clamp(y, half / height, 1 - half / height),
    zoom: closer,
  };
};

export const drawCrop = (canvas: HTMLCanvasElement, photo: ImageBitmap, crop: Crop) => {
  const { x, y, zoom } = fitCrop(photo, crop);
  const side = Math.min(photo.width, photo.height) / zoom;
  const ctx = canvas.getContext("2d")!;
  // A photo with see-through parts would turn black as a JPEG.
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    photo,
    x * photo.width - side / 2,
    y * photo.height - side / 2,
    side,
    side,
    0,
    0,
    canvas.width,
    canvas.height
  );
};

/** Sharp at the largest an avatar is shown beside a post, and a few kilobytes. */
const AVATAR = 144;
/** The database takes 20,000 characters. */
const LONGEST = 19_000;

/** The avatar to save, as an address that holds the whole picture. */
export const toAvatar = (photo: ImageBitmap, crop: Crop): string => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = AVATAR;
  drawCrop(canvas, photo, crop);
  let quality = 0.85;
  let address = canvas.toDataURL("image/jpeg", quality);
  while (address.length > LONGEST && quality > 0.2) {
    quality -= 0.15;
    address = canvas.toDataURL("image/jpeg", quality);
  }
  return address;
};
