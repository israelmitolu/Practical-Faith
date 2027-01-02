/*
 * Bends what is behind a piece of glass near its edges, the way a thick lens does. Only
 * Chromium can do this to the page behind an element. Safari does it to a copy of the page
 * (see mirror.ts). Everywhere else the glass is frosted, with the same light along its edge.
 */

interface Lens {
  width: number;
  height: number;
  radius: number;
  /** How far in from the edge it bends. */
  bezel: number;
}

/**
 * Which way, and how much, each point of the glass moves what's behind it: red for
 * across and green for down, with the middle value meaning not at all.
 */
export const lensPixels = ({ width, height, radius, bezel }: Lens) => {
  const pixels = new Uint8ClampedArray(width * height * 4);
  const r = Math.min(radius, width / 2, height / 2);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Distance to the edge of a rounded rectangle, and the direction out of it.
      const px = x + 0.5 - width / 2;
      const py = y + 0.5 - height / 2;
      const qx = Math.abs(px) - (width / 2 - r);
      const qy = Math.abs(py) - (height / 2 - r);
      const corner = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const inside = r - corner - Math.min(Math.max(qx, qy), 0);
      let [nx, ny] = qx > qy ? [1, 0] : [0, 1];
      if (qx > 0 && qy > 0) [nx, ny] = [qx / corner, qy / corner];

      const t = Math.min(1, Math.max(0, 1 - inside / bezel));
      const bend = t * t * 127;
      const i = (y * width + x) * 4;
      pixels[i] = 128 - Math.sign(px) * nx * bend;
      pixels[i + 1] = 128 - Math.sign(py) * ny * bend;
      pixels[i + 2] = 128;
      pixels[i + 3] = 255;
    }
  }
  return pixels;
};

/** The same as an image, with a margin around it where nothing moves. */
export const lensImage = (lens: Lens, margin: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = lens.width + margin * 2;
  canvas.height = lens.height + margin * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.fillStyle = "rgb(128 128 128)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const pixels = new ImageData(lensPixels(lens), lens.width, lens.height);
  ctx.putImageData(pixels, margin, margin);
  return canvas.toDataURL();
};

/**
 * How this browser can do it: to what's `behind` the glass, to a `copy` of it, or not at all.
 * Safari says it supports the first and then draws nothing, so this asks which engine it is,
 * from things that stay true when a browser is pretending to be a phone. Chromium also gives
 * its memory, except to pages that aren't secure, and phones very short on that get the frosted
 * kind, to keep scrolling smooth.
 */
export const howToBend = (): "behind" | "copy" | null => {
  if (matchMedia("(prefers-reduced-transparency: reduce), (prefers-contrast: more)").matches) {
    return null;
  }
  const { deviceMemory, vendor } = navigator as Navigator & { deviceMemory?: number };
  if (vendor.startsWith("Google")) return (deviceMemory ?? 8) >= 2 ? "behind" : null;
  return vendor.startsWith("Apple") ? "copy" : null;
};
