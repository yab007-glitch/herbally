import { encode, type QrCodeGenerateOptions } from "uqr";

export interface QrSvgModel {
  version: number;
  size: number;
  data: boolean[][];
  path: string;
}

/**
 * Generate a deterministic QR matrix and compact SVG path using MIT-licensed
 * `uqr` (ISO 18004, 100% offline / zero network calls).
 */
export function buildQrSvgModel(
  value: string,
  options: Pick<QrCodeGenerateOptions, "ecc" | "border"> = {}
): QrSvgModel {
  const normalized = value.trim();
  if (!normalized) {
    throw new Error("QR payload cannot be empty");
  }

  const qr = encode(normalized, {
    ecc: options.ecc ?? "M",
    border: options.border ?? 1,
  });

  const segments: string[] = [];
  for (let y = 0; y < qr.data.length; y += 1) {
    const row = qr.data[y];
    let x = 0;
    while (x < row.length) {
      if (!row[x]) {
        x += 1;
        continue;
      }
      let run = 1;
      while (x + run < row.length && row[x + run]) {
        run += 1;
      }
      segments.push(`M${x} ${y}h${run}v1h-${run}z`);
      x += run;
    }
  }

  return {
    version: qr.version,
    size: qr.size,
    data: qr.data,
    path: segments.join(""),
  };
}

function escapeXmlAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

/**
 * Serialize a standalone high-contrast SVG QR code string for non-React exports
 * or inspection tests.
 */
export function renderQrSvgString(
  value: string,
  options: Pick<QrCodeGenerateOptions, "ecc" | "border"> & {
    sizePx?: number;
    ariaLabel?: string;
  } = {}
): string {
  const model = buildQrSvgModel(value, options);
  const px = options.sizePx ?? 112;
  const label = escapeXmlAttr(options.ariaLabel ?? `QR code for ${value}`);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${model.size} ${model.size}" width="${px}" height="${px}" role="img" aria-label="${label}" shape-rendering="crispEdges">`,
    `<rect width="${model.size}" height="${model.size}" fill="#ffffff"/>`,
    `<path d="${model.path}" fill="#000000"/>`,
    `</svg>`,
  ].join("");
}
