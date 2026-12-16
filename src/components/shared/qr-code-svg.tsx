import { buildQrSvgModel } from "@/lib/utils/qr-svg";
import { cn } from "@/lib/utils";

interface QrCodeSvgProps {
  value: string;
  size?: number;
  ecc?: "L" | "M" | "Q" | "H";
  border?: number;
  ariaLabel: string;
  className?: string;
}

/**
 * Offline self-contained crisp SVG QR code rendered entirely client-side with a
 * permanent high-contrast white quiet zone and black modules for screen & print.
 */
export function QrCodeSvg({
  value,
  size = 96,
  ecc = "M",
  border = 1,
  ariaLabel,
  className,
}: QrCodeSvgProps) {
  const model = buildQrSvgModel(value, { ecc, border });

  return (
    <svg
      viewBox={`0 0 ${model.size} ${model.size}`}
      width={size}
      height={size}
      role="img"
      aria-label={ariaLabel}
      data-qr-version={model.version}
      data-qr-size={model.size}
      shapeRendering="crispEdges"
      className={cn(
        "shrink-0 rounded border border-border/80 bg-white",
        className
      )}
    >
      <rect width={model.size} height={model.size} fill="#ffffff" />
      <path d={model.path} fill="#000000" />
    </svg>
  );
}
